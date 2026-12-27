import type { RealtimeChannel } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FREE_STUN_ICE_SERVERS,
  getSupabaseSignalingClient,
  isSignalingConfigured,
} from '../mobileTransfer/config';
import { attachUserActivityListeners } from '../mobileTransfer/inactivity';
import {
  computeFileSha256,
  computePeerProof,
  derivePrintChannelName,
  generateSessionId,
  parseMobilePrintHash,
  parsePrintControlMessage,
  PRINT_BACKPRESSURE_HIGH,
  PRINT_BACKPRESSURE_LOW,
  PRINT_CHUNK_SIZE_BYTES,
  PRINT_ICE_TIMEOUT_MS,
  PRINT_SESSION_TTL_MS,
  type MobilePrintParams,
  type PrintControlMessage,
  type PrintSignalEnvelope,
  validatePrintFileMetadata,
  validatePrintMagicBytes,
} from './printProtocol';

export type MobilePrintStatus =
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

export interface MobilePrintProgress {
  fileIndex: number;
  fileCount: number;
  fileName: string;
  sentBytes: number;
  totalBytes: number;
  percent: number;
}

export function useMobilePrintSession(rawHash: string) {
  const [params, setParams] = useState<MobilePrintParams | null>(null);
  const [status, setStatus] = useState<MobilePrintStatus>('validating');
  const [errorMessage, setErrorMessage] = useState('');
  const [remainingMs, setRemainingMs] = useState(0);
  const [progress, setProgress] = useState<MobilePrintProgress | null>(null);
  const [uploadedNames, setUploadedNames] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const timerRef = useRef<number | null>(null);
  const iceTimeoutRef = useRef<number | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const remoteDescSetRef = useRef(false);
  const ackWaiterRef = useRef<((msg: PrintControlMessage) => void) | null>(null);
  const idleDeadlineRef = useRef<number>(Date.now() + PRINT_SESSION_TTL_MS);
  const lastActivitySentRef = useRef(0);
  const mountedRef = useRef(true);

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

    const ch = channelRef.current;
    channelRef.current = null;
    if (ch) {
      try {
        const client = getSupabaseSignalingClient();
        void ch.unsubscribe().finally(() => {
          void client.removeChannel(ch);
        });
      } catch {
        // Ignore when unconfigured.
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const parsed = parseMobilePrintHash(rawHash);
    if (!parsed.ok) {
      setStatus(parsed.reason === 'expired' ? 'expired' : 'invalid');
      setErrorMessage(parsed.message);
      return;
    }
    if (!isSignalingConfigured()) {
      setStatus('unconfigured');
      setErrorMessage('Supabase Realtime signaling is not configured on this deployment.');
      return;
    }

    const sessionParams = parsed.params;
    setParams(sessionParams);
    idleDeadlineRef.current = Math.min(sessionParams.expiresAt, Date.now() + PRINT_SESSION_TTL_MS);
    setRemainingMs(Math.max(0, idleDeadlineRef.current - Date.now()));
    setErrorMessage('');
    setStatus('connecting');

    let cancelled = false;
    const peerId = generateSessionId();

    const start = async () => {
      try {
        const tokenProof = await computePeerProof(
          sessionParams.token,
          sessionParams.sessionId,
          peerId
        );
        const channelName = await derivePrintChannelName(sessionParams.token);
        if (cancelled) return;

        const client = getSupabaseSignalingClient();
        const channel = client.channel(channelName, {
          config: { broadcast: { self: false, ack: false } },
        });
        channelRef.current = channel;

        const sendSignal = async (payload: PrintSignalEnvelope) => {
          if (channelRef.current !== channel) return;
          await channel.send({ type: 'broadcast', event: 'print-signal', payload });
        };

        const fail = (message: string, target: MobilePrintStatus = 'error') => {
          if (cancelled || !mountedRef.current) return;
          cleanup();
          setErrorMessage(message);
          setProgress(null);
          setStatus(target);
        };

        channel.on('broadcast', { event: 'print-signal' }, async ({ payload }) => {
          if (cancelled || !payload || typeof payload !== 'object') return;
          const env = payload as PrintSignalEnvelope;
          if (env.sessionId !== sessionParams.sessionId || env.peerId !== peerId) return;

          if (env.type === 'session-rejected') {
            const msg =
              env.reason === 'already-paired'
                ? 'This print session is already paired with another phone. Generate a fresh QR code on the desktop.'
                : env.reason === 'expired'
                  ? 'This QR print session has expired.'
                  : 'Connection rejected by the desktop session.';
            fail(msg, env.reason === 'expired' ? 'expired' : 'rejected');
            return;
          }

          if (env.type === 'session-closed') {
            fail(
              env.reason === 'inactivity'
                ? 'This QR print session closed after 5 minutes of inactivity. Scan a new QR code to upload more documents.'
                : 'The desktop print session was closed. Scan a new QR code to upload more documents.',
              'expired'
            );
            return;
          }

          if (env.type === 'rtc-offer' && env.sdp) {
            const pc = new RTCPeerConnection({ iceServers: FREE_STUN_ICE_SERVERS });
            pcRef.current = pc;
            pendingIceRef.current = [];
            remoteDescSetRef.current = false;

            pc.ondatachannel = (ev) => {
              const dc = ev.channel;
              dc.binaryType = 'arraybuffer';
              dcRef.current = dc;

              dc.onopen = () => {
                if (cancelled || !mountedRef.current) return;
                if (iceTimeoutRef.current !== null) {
                  window.clearTimeout(iceTimeoutRef.current);
                  iceTimeoutRef.current = null;
                }
                idleDeadlineRef.current = Math.min(sessionParams.expiresAt, Date.now() + PRINT_SESSION_TTL_MS);
                setRemainingMs(Math.max(0, idleDeadlineRef.current - Date.now()));
                setStatus('connected');
              };

              dc.onmessage = (msgEv) => {
                if (typeof msgEv.data !== 'string') return;
                const ctrl = parsePrintControlMessage(msgEv.data);
                if (!ctrl) return;
                if (ctrl.type === 'keepalive') {
                  idleDeadlineRef.current = Math.min(sessionParams.expiresAt, Date.now() + ctrl.remainingMs);
                  setRemainingMs(Math.max(0, idleDeadlineRef.current - Date.now()));
                  return;
                }
                if (ctrl.type === 'activity') {
                  idleDeadlineRef.current = Math.min(sessionParams.expiresAt, Date.now() + PRINT_SESSION_TTL_MS);
                  setRemainingMs(Math.max(0, idleDeadlineRef.current - Date.now()));
                  return;
                }
                if (ctrl.type === 'abort') {
                  ackWaiterRef.current?.(ctrl);
                  setErrorMessage(ctrl.error);
                  setProgress(null);
                  setStatus('connected');
                  return;
                }
                ackWaiterRef.current?.(ctrl);
              };

              dc.onclose = () => {
                if (cancelled || !mountedRef.current) return;
                setProgress(null);
                setStatus((prev) => (prev === 'expired' || prev === 'rejected' ? prev : 'error'));
                setErrorMessage((prev) =>
                  prev || 'Connection closed by desktop. Scan a new QR code to reconnect.'
                );
              };
            };

            pc.onicecandidate = (ev) => {
              if (!ev.candidate || cancelled) return;
              void sendSignal({
                type: 'rtc-ice',
                sessionId: sessionParams.sessionId,
                peerId,
                tokenProof,
                candidate: ev.candidate.toJSON(),
              });
            };

            pc.onconnectionstatechange = () => {
              if (cancelled || !mountedRef.current) return;
              if (pc.connectionState === 'failed') {
                fail('Direct connection to desktop failed. Try switching both devices to Wi-Fi and retry.');
              }
            };

            await pc.setRemoteDescription(new RTCSessionDescription(env.sdp));
            remoteDescSetRef.current = true;
            const queued = pendingIceRef.current.splice(0, pendingIceRef.current.length);
            for (const c of queued) {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(c));
              } catch {
                // Ignore stale ICE candidates.
              }
            }

            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await sendSignal({
              type: 'rtc-answer',
              sessionId: sessionParams.sessionId,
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
                // Ignore stale ICE candidates.
              }
            }
          }
        });

        iceTimeoutRef.current = window.setTimeout(() => {
          if (cancelled || !mountedRef.current) return;
          if (!dcRef.current || dcRef.current.readyState !== 'open') {
            fail('Could not connect to your desktop tab. Check that the QR page is still open and retry.');
          }
        }, PRINT_ICE_TIMEOUT_MS);

        channel.subscribe((subStatus) => {
          if (cancelled || !mountedRef.current) return;
          if (subStatus === 'SUBSCRIBED') {
            void sendSignal({
              type: 'mobile-hello',
              sessionId: sessionParams.sessionId,
              peerId,
              tokenProof,
            });
          } else if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT') {
            fail('Unable to join the temporary signaling channel.');
          }
        });

        timerRef.current = window.setInterval(() => {
          if (cancelled || !mountedRef.current) return;
          const left = Math.min(sessionParams.expiresAt, idleDeadlineRef.current) - Date.now();
          if (left <= 0) {
            setRemainingMs(0);
            fail('This QR print session closed after 5 minutes of inactivity. Scan a new QR code on desktop.', 'expired');
          } else {
            setRemainingMs(left);
          }
        }, 1000);
      } catch (err) {
        if (!cancelled && mountedRef.current) {
          setStatus('error');
          setErrorMessage(err instanceof Error ? err.message : 'Unable to start mobile connection.');
        }
      }
    };

    void start();

    return () => {
      cancelled = true;
      mountedRef.current = false;
      cleanup();
    };
  }, [rawHash, attempt, cleanup]);

  // Notify desktop when the user interacts on the phone upload page.
  useEffect(() => {
    if (status !== 'connected' && status !== 'uploading' && status !== 'success') return;
    return attachUserActivityListeners(() => {
      const now = Date.now();
      idleDeadlineRef.current = Math.max(
        idleDeadlineRef.current,
        params ? Math.min(params.expiresAt, now + PRINT_SESSION_TTL_MS) : now + PRINT_SESSION_TTL_MS
      );
      setRemainingMs(Math.max(0, idleDeadlineRef.current - now));
      const dc = dcRef.current;
      if (dc && dc.readyState === 'open' && now - lastActivitySentRef.current >= 5000) {
        lastActivitySentRef.current = now;
        dc.send(JSON.stringify({ type: 'activity' }));
      }
    });
  }, [status, params]);

  const waitForAck = (timeoutMs = 15000): Promise<PrintControlMessage> =>
    new Promise((resolve, reject) => {
      const t = window.setTimeout(() => {
        ackWaiterRef.current = null;
        reject(new Error('Desktop confirmation timed out.'));
      }, timeoutMs);
      ackWaiterRef.current = (msg) => {
        window.clearTimeout(t);
        ackWaiterRef.current = null;
        resolve(msg);
      };
    });

  const waitForBackpressure = async (dc: RTCDataChannel) => {
    if (dc.bufferedAmount <= PRINT_BACKPRESSURE_HIGH) return;
    await new Promise<void>((resolve) => {
      dc.bufferedAmountLowThreshold = PRINT_BACKPRESSURE_LOW;
      const done = () => {
        dc.onbufferedamountlow = null;
        resolve();
      };
      dc.onbufferedamountlow = done;
      window.setTimeout(done, 400);
    });
  };

  const uploadFiles = useCallback(async (files: File[]) => {
    const dc = dcRef.current;
    if (!dc || dc.readyState !== 'open') {
      setErrorMessage('Not connected to desktop yet. Please wait or retry.');
      return;
    }
    if (files.length === 0) return;

    setErrorMessage('');
    setStatus('uploading');
    const sentNames: string[] = [];

    try {
      dc.send(JSON.stringify({ type: 'batch-start', fileCount: files.length }));

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const check = validatePrintFileMetadata(file);
        if (!check.valid || !check.kind || !check.safeName || !check.canonicalMime) {
          throw new Error(check.error ?? `Unsupported file: ${file.name}`);
        }

        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        if (!validatePrintMagicBytes(bytes, check.safeName, check.kind)) {
          throw new Error(`${file.name} does not match the expected file format signature.`);
        }
        const sha256 = await computeFileSha256(bytes);
        const totalChunks = Math.ceil(bytes.byteLength / PRINT_CHUNK_SIZE_BYTES);

        dc.send(
          JSON.stringify({
            type: 'file-start',
            index: i,
            name: check.safeName,
            size: bytes.byteLength,
            mimeType: check.canonicalMime,
            totalChunks,
            sha256,
          })
        );

        let sentBytes = 0;
        for (let offset = 0; offset < bytes.byteLength; offset += PRINT_CHUNK_SIZE_BYTES) {
          if (dc.readyState !== 'open') {
            throw new Error('Connection lost during upload.');
          }
          await waitForBackpressure(dc);
          const slice = bytes.subarray(offset, Math.min(bytes.byteLength, offset + PRINT_CHUNK_SIZE_BYTES));
          dc.send(slice);
          sentBytes += slice.byteLength;
          setProgress({
            fileIndex: i + 1,
            fileCount: files.length,
            fileName: check.safeName,
            sentBytes,
            totalBytes: bytes.byteLength,
            percent: Math.min(100, Math.round((sentBytes / bytes.byteLength) * 100)),
          });
        }

        dc.send(JSON.stringify({ type: 'file-end', index: i }));
        const ack = await waitForAck();
        if (ack.type === 'file-ack' && !ack.ok) {
          throw new Error(ack.error ?? `${check.safeName} was rejected by desktop.`);
        }
        if (ack.type === 'abort') {
          throw new Error(ack.error);
        }
        sentNames.push(check.safeName);
      }

      dc.send(JSON.stringify({ type: 'batch-end' }));
      const batchAck = await waitForAck();
      if (batchAck.type === 'batch-ack' && !batchAck.ok) {
        throw new Error(batchAck.error ?? 'Desktop could not finalize the upload.');
      }

      setUploadedNames((prev) => [...prev, ...sentNames]);
      setProgress(null);
      setStatus('success');
    } catch (err) {
      setProgress(null);
      setErrorMessage(err instanceof Error ? err.message : 'Upload failed.');
      setStatus('connected');
    }
  }, []);

  const uploadMore = useCallback(() => {
    setErrorMessage('');
    if (dcRef.current && dcRef.current.readyState === 'open') {
      setStatus('connected');
    } else {
      setAttempt((a) => a + 1);
    }
  }, []);

  const retryConnection = useCallback(() => {
    cleanup();
    setAttempt((a) => a + 1);
  }, [cleanup]);

  return {
    params,
    status,
    errorMessage,
    remainingMs,
    progress,
    uploadedNames,
    uploadFiles,
    uploadMore,
    retryConnection,
  };
}
