import type { RealtimeChannel } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BACKPRESSURE_HIGH_WATER_MARK,
  BACKPRESSURE_LOW_WATER_MARK,
  CHUNK_SIZE_BYTES,
  FREE_STUN_ICE_SERVERS,
  getSupabaseSignalingClient,
  ICE_CONNECT_TIMEOUT_MS,
  isSignalingConfigured,
  SESSION_TTL_MS,
} from './config';
import { attachUserActivityListeners } from './inactivity';
import {
  computeFileSha256,
  computePeerProof,
  deriveChannelName,
  generateSessionId,
  parseControlMessage,
  parseMobileUploadHash,
  splitBufferIntoChunks,
  type ControlMessage,
  type MobileUploadParams,
  type SignalingEnvelope,
  validateMagicBytes,
  validateTransferFileMetadata,
} from './protocol';

export type MobileSessionStatus =
  | 'validating'
  | 'unconfigured'
  | 'invalid'
  | 'expired'
  | 'rejected'
  | 'connecting'
  | 'connected'
  | 'uploading'
  | 'success'
  | 'error';

export interface MobileUploadProgress {
  fileIndex: number;
  fileCount: number;
  fileName: string;
  sentBytes: number;
  totalBytes: number;
  percent: number;
}

export function useMobileTransferSession(rawHash: string) {
  const [params, setParams] = useState<MobileUploadParams | null>(null);
  const [status, setStatus] = useState<MobileSessionStatus>('validating');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [remainingMs, setRemainingMs] = useState<number>(0);
  const [progress, setProgress] = useState<MobileUploadProgress | null>(null);
  const [uploadedNames, setUploadedNames] = useState<string[]>([]);
  const [attempt, setAttempt] = useState<number>(0);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const peerIdRef = useRef<string>('');
  const tokenProofRef = useRef<string>('');
  const desktopProofRef = useRef<string>('');
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const remoteDescSetRef = useRef<boolean>(false);
  const timerRef = useRef<number | null>(null);
  const iceTimeoutRef = useRef<number | null>(null);
  const ackWaiterRef = useRef<((msg: ControlMessage) => void) | null>(null);
  const idleDeadlineRef = useRef<number>(Date.now() + SESSION_TTL_MS);
  const lastActivitySentRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);
  const transferDoneRef = useRef<boolean>(false);

  const cleanup = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (iceTimeoutRef.current !== null) {
      window.clearTimeout(iceTimeoutRef.current);
      iceTimeoutRef.current = null;
    }
    ackWaiterRef.current = null;

    const dc = dcRef.current;
    dcRef.current = null;
    if (dc) {
      dc.onopen = null;
      dc.onmessage = null;
      dc.onclose = null;
      dc.onerror = null;
      try {
        dc.close();
      } catch {
        // Ignore close errors.
      }
    }

    const pc = pcRef.current;
    pcRef.current = null;
    if (pc) {
      pc.onicecandidate = null;
      pc.ondatachannel = null;
      pc.onconnectionstatechange = null;
      try {
        pc.close();
      } catch {
        // Ignore close errors.
      }
    }

    pendingIceRef.current = [];
    remoteDescSetRef.current = false;

    const channel = channelRef.current;
    channelRef.current = null;
    if (channel) {
      try {
        const client = getSupabaseSignalingClient();
        void channel.unsubscribe().finally(() => {
          void client.removeChannel(channel);
        });
      } catch {
        // Ignore if client not initialized.
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    transferDoneRef.current = false;
    cleanup();
    setErrorMessage('');
    setProgress(null);

    const parsed = parseMobileUploadHash(rawHash);
    if (!parsed.ok) {
      setParams(null);
      setStatus(parsed.reason === 'expired' ? 'expired' : 'invalid');
      setErrorMessage(parsed.message);
      return;
    }

    setParams(parsed.params);
    idleDeadlineRef.current = Math.min(parsed.params.expiresAt, Date.now() + SESSION_TTL_MS);
    setRemainingMs(Math.max(0, idleDeadlineRef.current - Date.now()));

    if (!isSignalingConfigured()) {
      setStatus('unconfigured');
      setErrorMessage(
        'Supabase Realtime signaling is not configured on this deployment. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable mobile QR transfer.'
      );
      return;
    }

    setStatus('connecting');
    let cancelled = false;
    const activeParams = parsed.params;

    const connect = async () => {
      try {
        const peerId = generateSessionId();
        const tokenProof = await computePeerProof(
          activeParams.token,
          activeParams.sessionId,
          peerId
        );
        const channelName = await deriveChannelName(activeParams.token);

        if (cancelled || !mountedRef.current) return;

        peerIdRef.current = peerId;
        tokenProofRef.current = tokenProof;
        desktopProofRef.current = '';

        const client = getSupabaseSignalingClient();
        const channel = client.channel(channelName, {
          config: {
            broadcast: { self: false, ack: false },
          },
        });
        channelRef.current = channel;

        const sendSignal = async (payload: SignalingEnvelope) => {
          const ch = channelRef.current;
          if (!ch) return;
          await ch.send({
            type: 'broadcast',
            event: 'signal',
            payload,
          });
        };

        const fail = (nextStatus: MobileSessionStatus, message: string) => {
          if (cancelled || !mountedRef.current || transferDoneRef.current) return;
          cleanup();
          setErrorMessage(message);
          setStatus(nextStatus);
        };

        timerRef.current = window.setInterval(() => {
          const left = Math.min(activeParams.expiresAt, idleDeadlineRef.current) - Date.now();
          if (left <= 0) {
            setRemainingMs(0);
            fail(
              'expired',
              'This QR transfer session closed after 5 minutes of inactivity. Please generate a new QR code on your computer.'
            );
          } else {
            setRemainingMs(left);
          }
        }, 1000);

        iceTimeoutRef.current = window.setTimeout(() => {
          if (!dcRef.current || dcRef.current.readyState !== 'open') {
            fail(
              'error',
              'Could not reach your desktop browser via WebRTC. Make sure both devices are online and try again. Strict corporate/cellular networks may block direct peer-to-peer connections.'
            );
          }
        }, ICE_CONNECT_TIMEOUT_MS);

        channel.on('broadcast', { event: 'signal' }, async ({ payload }) => {
          if (cancelled || !mountedRef.current || !payload || typeof payload !== 'object') return;
          const env = payload as SignalingEnvelope;
          if (env.sessionId !== activeParams.sessionId || env.peerId !== peerId) return;

          if (env.type === 'session-rejected') {
            const reasonMsg =
              env.reason === 'already-paired'
                ? 'This QR code is already paired with another mobile device. Generate a new QR code on your computer.'
                : env.reason === 'expired'
                  ? 'This QR transfer session has expired.'
                  : env.reason === 'used'
                    ? 'This one-time QR transfer session has already been completed.'
                    : 'Unauthorized or invalid session token. Please scan a fresh QR code.';
            fail(env.reason === 'expired' ? 'expired' : 'rejected', reasonMsg);
            return;
          }

          if (env.type === 'session-closed') {
            if (!transferDoneRef.current) {
              if (env.reason === 'inactivity') {
                fail(
                  'expired',
                  'This QR transfer session closed after 5 minutes of inactivity. Generate a new QR code to retry.'
                );
              } else {
                fail(
                  'error',
                  'The desktop browser closed this transfer session. Generate a new QR code to retry.'
                );
              }
            }
            return;
          }

          if (env.type === 'desktop-ready') {
            if (!env.desktopProof || typeof env.desktopProof !== 'string') return;
            desktopProofRef.current = env.desktopProof;
            return;
          }

          // Ignore WebRTC signaling messages unless bound to the authorized desktop proof.
          if (!desktopProofRef.current || env.desktopProof !== desktopProofRef.current) {
            return;
          }

          if (env.type === 'rtc-offer' && env.sdp) {
            const pc = new RTCPeerConnection({ iceServers: FREE_STUN_ICE_SERVERS });
            pcRef.current = pc;
            pendingIceRef.current = [];
            remoteDescSetRef.current = false;

            pc.ondatachannel = (event) => {
              const dc = event.channel;
              dc.binaryType = 'arraybuffer';
              dc.bufferedAmountLowThreshold = BACKPRESSURE_LOW_WATER_MARK;
              dcRef.current = dc;

              dc.onopen = () => {
                if (cancelled || !mountedRef.current) return;
                if (iceTimeoutRef.current !== null) {
                  window.clearTimeout(iceTimeoutRef.current);
                  iceTimeoutRef.current = null;
                }
                idleDeadlineRef.current = Math.min(activeParams.expiresAt, Date.now() + SESSION_TTL_MS);
                setRemainingMs(Math.max(0, idleDeadlineRef.current - Date.now()));
                setStatus('connected');
              };

              dc.onmessage = (msgEvent) => {
                if (typeof msgEvent.data !== 'string') return;
                const ctrl = parseControlMessage(msgEvent.data);
                if (!ctrl) return;
                if (ctrl.type === 'keepalive') {
                  idleDeadlineRef.current = Math.min(activeParams.expiresAt, Date.now() + ctrl.remainingMs);
                  setRemainingMs(Math.max(0, idleDeadlineRef.current - Date.now()));
                  return;
                }
                if (ctrl.type === 'activity') {
                  idleDeadlineRef.current = Math.min(activeParams.expiresAt, Date.now() + SESSION_TTL_MS);
                  setRemainingMs(Math.max(0, idleDeadlineRef.current - Date.now()));
                  return;
                }
                if (ctrl.type === 'abort') {
                  const waiter = ackWaiterRef.current;
                  ackWaiterRef.current = null;
                  if (waiter) waiter(ctrl);
                  fail('error', ctrl.error || 'Transfer aborted by desktop.');
                  return;
                }
                const waiter = ackWaiterRef.current;
                if (waiter) {
                  ackWaiterRef.current = null;
                  waiter(ctrl);
                }
              };

              dc.onclose = () => {
                if (cancelled || !mountedRef.current || transferDoneRef.current) return;
                fail('error', 'Connection to the desktop browser closed unexpectedly. Please retry.');
              };

              dc.onerror = () => {
                if (cancelled || !mountedRef.current || transferDoneRef.current) return;
                fail('error', 'WebRTC data channel error. Please check your network and retry.');
              };
            };

            pc.onicecandidate = (event) => {
              if (!event.candidate || cancelled) return;
              void sendSignal({
                type: 'rtc-ice',
                sessionId: activeParams.sessionId,
                peerId,
                tokenProof,
                candidate: event.candidate.toJSON(),
              });
            };

            pc.onconnectionstatechange = () => {
              if (cancelled || !mountedRef.current || transferDoneRef.current) return;
              if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
                fail(
                  'error',
                  'Direct peer-to-peer connection failed due to restrictive network conditions. No files were uploaded to cloud storage.'
                );
              }
            };

            await pc.setRemoteDescription(new RTCSessionDescription(env.sdp));
            remoteDescSetRef.current = true;

            const queued = pendingIceRef.current.splice(0, pendingIceRef.current.length);
            for (const candidate of queued) {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(candidate));
              } catch {
                // Ignore stale ICE candidate errors.
              }
            }

            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await sendSignal({
              type: 'rtc-answer',
              sessionId: activeParams.sessionId,
              peerId,
              tokenProof,
              sdp: pc.localDescription ?? answer,
            });
            return;
          }

          if (env.type === 'rtc-ice' && env.candidate) {
            const pc = pcRef.current;
            if (!pc || !remoteDescSetRef.current) {
              pendingIceRef.current.push(env.candidate);
            } else {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(env.candidate));
              } catch {
                // Ignore stale ICE candidate errors.
              }
            }
          }
        });

        channel.subscribe((subStatus) => {
          if (cancelled || !mountedRef.current) return;
          if (subStatus === 'SUBSCRIBED') {
            void sendSignal({
              type: 'mobile-hello',
              sessionId: activeParams.sessionId,
              peerId,
              tokenProof,
            });
          } else if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT') {
            fail('error', 'Failed to reach temporary signaling server. Check your internet connection.');
          }
        });
      } catch (err) {
        if (!cancelled && mountedRef.current) {
          cleanup();
          setStatus('error');
          setErrorMessage(err instanceof Error ? err.message : 'Unable to connect to desktop session.');
        }
      }
    };

    void connect();

    return () => {
      cancelled = true;
      mountedRef.current = false;
      cleanup();
    };
  }, [rawHash, attempt, cleanup]);

  // Keep the paired desktop session alive while the user interacts on the phone.
  useEffect(() => {
    if (status !== 'connected' && status !== 'uploading') return;
    return attachUserActivityListeners(() => {
      const now = Date.now();
      idleDeadlineRef.current = Math.max(
        idleDeadlineRef.current,
        params ? Math.min(params.expiresAt, now + SESSION_TTL_MS) : now + SESSION_TTL_MS
      );
      setRemainingMs(Math.max(0, idleDeadlineRef.current - now));
      const dc = dcRef.current;
      if (dc && dc.readyState === 'open' && now - lastActivitySentRef.current >= 5000) {
        lastActivitySentRef.current = now;
        dc.send(JSON.stringify({ type: 'activity' }));
      }
    });
  }, [status, params]);

  const waitForBufferDrain = (dc: RTCDataChannel): Promise<void> => {
    if (dc.bufferedAmount < BACKPRESSURE_HIGH_WATER_MARK) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const onLow = () => {
        dc.removeEventListener('bufferedamountlow', onLow);
        dc.removeEventListener('close', onClose);
        resolve();
      };
      const onClose = () => {
        dc.removeEventListener('bufferedamountlow', onLow);
        dc.removeEventListener('close', onClose);
        reject(new Error('Connection closed during transfer.'));
      };
      dc.addEventListener('bufferedamountlow', onLow);
      dc.addEventListener('close', onClose);
    });
  };

  const waitForControlAck = (
    expectedType: 'file-ack' | 'batch-ack',
    timeoutMs = 20000
  ): Promise<ControlMessage> => {
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        ackWaiterRef.current = null;
        reject(new Error('Timed out waiting for confirmation from your computer.'));
      }, timeoutMs);

      ackWaiterRef.current = (msg) => {
        window.clearTimeout(timer);
        if (msg.type === 'abort') {
          reject(new Error(msg.error || 'Transfer aborted.'));
          return;
        }
        if (msg.type === expectedType) {
          resolve(msg);
          return;
        }
        reject(new Error('Unexpected response from desktop browser.'));
      };
    });
  };

  const uploadFiles = useCallback(
    async (files: File[]) => {
      const dc = dcRef.current;
      if (!params || !dc || dc.readyState !== 'open') {
        setErrorMessage('Not connected to your desktop browser yet.');
        return;
      }
      if (files.length === 0) {
        setErrorMessage('Please select at least one file first.');
        return;
      }

      setErrorMessage('');
      setStatus('uploading');

      try {
        // Validate metadata and magic bytes locally before transmitting any chunk.
        const prepared: {
          name: string;
          mimeType: string;
          bytes: Uint8Array;
          sha256: string;
        }[] = [];

        for (const file of files) {
          const check = validateTransferFileMetadata(file, params.acceptedKinds);
          if (!check.valid || !check.kind || !check.safeName || !check.canonicalMime) {
            throw new Error(check.error ?? `Invalid file: ${file.name}`);
          }
          const buffer = await file.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          if (!validateMagicBytes(bytes, check.kind)) {
            throw new Error(
              `${file.name} does not match a valid ${check.kind.toUpperCase()} file signature.`
            );
          }
          const sha256 = await computeFileSha256(bytes);
          prepared.push({
            name: check.safeName,
            mimeType: check.canonicalMime,
            bytes,
            sha256,
          });
        }

        dc.send(JSON.stringify({ type: 'batch-start', fileCount: prepared.length }));

        for (let i = 0; i < prepared.length; i++) {
          const item = prepared[i];
          const chunks = splitBufferIntoChunks(item.bytes, CHUNK_SIZE_BYTES);

          dc.send(
            JSON.stringify({
              type: 'file-start',
              index: i,
              name: item.name,
              size: item.bytes.byteLength,
              mimeType: item.mimeType,
              totalChunks: chunks.length,
              sha256: item.sha256,
            })
          );

          let sentBytes = 0;
          for (const chunk of chunks) {
            await waitForBufferDrain(dc);
            if (dc.readyState !== 'open') {
              throw new Error('Connection interrupted during file transfer.');
            }
            const copy = new Uint8Array(chunk.byteLength);
            copy.set(chunk);
            dc.send(copy.buffer);
            sentBytes += chunk.byteLength;
            setProgress({
              fileIndex: i + 1,
              fileCount: prepared.length,
              fileName: item.name,
              sentBytes,
              totalBytes: item.bytes.byteLength,
              percent: Math.min(100, Math.round((sentBytes / item.bytes.byteLength) * 100)),
            });
          }

          dc.send(JSON.stringify({ type: 'file-end', index: i }));
          const ack = await waitForControlAck('file-ack');
          if (ack.type === 'file-ack' && !ack.ok) {
            throw new Error(ack.error ?? `${item.name} was rejected by the desktop browser.`);
          }
        }

        dc.send(JSON.stringify({ type: 'batch-end' }));
        const batchAck = await waitForControlAck('batch-ack');
        if (batchAck.type === 'batch-ack' && !batchAck.ok) {
          throw new Error(batchAck.error ?? 'Desktop browser could not finalize the transfer.');
        }

        transferDoneRef.current = true;
        setUploadedNames(prepared.map((p) => p.name));
        setProgress(null);
        setStatus('success');

        window.setTimeout(() => cleanup(), 400);
      } catch (err) {
        if (!mountedRef.current) return;
        setProgress(null);
        setErrorMessage(err instanceof Error ? err.message : 'File transfer failed.');
        if (dcRef.current && dcRef.current.readyState === 'open') {
          setStatus('connected');
        } else {
          setStatus('error');
        }
      }
    },
    [params, cleanup]
  );

  const retryConnection = useCallback(() => {
    transferDoneRef.current = false;
    setAttempt((n) => n + 1);
  }, []);

  return {
    params,
    status,
    errorMessage,
    remainingMs,
    progress,
    uploadedNames,
    uploadFiles,
    retryConnection,
  };
}
