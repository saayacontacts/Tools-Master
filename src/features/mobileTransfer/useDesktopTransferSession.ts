import type { RealtimeChannel } from '@supabase/supabase-js';
import QRCode from 'qrcode';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FREE_STUN_ICE_SERVERS,
  getSupabaseSignalingClient,
  ICE_CONNECT_TIMEOUT_MS,
  isSignalingConfigured,
  MAX_BATCH_FILES,
  MAX_TRANSFER_BYTES,
  SESSION_TTL_MS,
  type TransferFileKind,
} from './config';
import { attachUserActivityListeners } from './inactivity';
import {
  buildMobileUploadUrl,
  computeDesktopProof,
  computeFileSha256,
  deriveChannelName,
  DesktopSessionGuard,
  parseControlMessage,
  type ControlMessage,
  type SignalingEnvelope,
  validateMagicBytes,
  validateTransferFileMetadata,
} from './protocol';
import { trackQrEvent, type QrAnalyticsParams } from '../../utils/analytics';

export type DesktopSessionStatus =
  | 'idle'
  | 'unconfigured'
  | 'initializing'
  | 'waiting'
  | 'connecting'
  | 'connected'
  | 'receiving'
  | 'success'
  | 'expired'
  | 'error';

export interface TransferProgressState {
  fileIndex: number;
  fileCount: number;
  fileName: string;
  receivedBytes: number;
  totalBytes: number;
  percent: number;
}

interface IncomingFileBuffer {
  index: number;
  name: string;
  canonicalMime: string;
  kind: TransferFileKind;
  expectedSize: number;
  expectedSha256: string;
  chunks: Uint8Array[];
  receivedBytes: number;
}

interface UseDesktopTransferSessionOptions {
  acceptedKinds: TransferFileKind[];
  multiple: boolean;
  toolLabel: string;
  onFilesReceived: (files: File[]) => void;
}

export function useDesktopTransferSession({
  acceptedKinds,
  multiple,
  toolLabel,
  onFilesReceived,
}: UseDesktopTransferSessionOptions) {
  const [status, setStatus] = useState<DesktopSessionStatus>('idle');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [mobileUrl, setMobileUrl] = useState<string>('');
  const [remainingMs, setRemainingMs] = useState<number>(SESSION_TTL_MS);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [receivedFileNames, setReceivedFileNames] = useState<string[]>([]);
  const [progress, setProgress] = useState<TransferProgressState | null>(null);

  const guardRef = useRef<DesktopSessionGuard | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const timerRef = useRef<number | null>(null);
  const iceTimeoutRef = useRef<number | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const remoteDescSetRef = useRef<boolean>(false);
  const mountedRef = useRef<boolean>(true);
  const lastKeepaliveSentRef = useRef<number>(0);
  const lastChunkActivityRef = useRef<number>(0);
  const onFilesReceivedRef = useRef(onFilesReceived);
  onFilesReceivedRef.current = onFilesReceived;

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (iceTimeoutRef.current !== null) {
      window.clearTimeout(iceTimeoutRef.current);
      iceTimeoutRef.current = null;
    }
  }, []);

  const teardownConnections = useCallback((notifyPeer = false, reason?: string) => {
    clearTimers();

    const dc = dcRef.current;
    dcRef.current = null;
    if (dc) {
      dc.onmessage = null;
      dc.onopen = null;
      dc.onclose = null;
      dc.onerror = null;
      try {
        dc.close();
      } catch {
        // Ignore close errors during teardown.
      }
    }

    const pc = pcRef.current;
    pcRef.current = null;
    if (pc) {
      pc.onicecandidate = null;
      pc.onconnectionstatechange = null;
      pc.oniceconnectionstatechange = null;
      try {
        pc.close();
      } catch {
        // Ignore close errors during teardown.
      }
    }

    pendingIceRef.current = [];
    remoteDescSetRef.current = false;

    const channel = channelRef.current;
    const guard = guardRef.current;
    channelRef.current = null;

    if (channel) {
      if (notifyPeer && guard && guard.activePeerId) {
        const closedMsg: SignalingEnvelope = {
          type: 'session-closed',
          sessionId: guard.sessionId,
          peerId: guard.activePeerId,
          ...(reason ? { reason } : {}),
        };
        void channel.send({ type: 'broadcast', event: 'signal', payload: closedMsg });
      }
      try {
        const client = getSupabaseSignalingClient();
        void channel.unsubscribe().finally(() => {
          void client.removeChannel(channel);
        });
      } catch {
        // Signaling client may not be initialized if unconfigured.
      }
    }

    if (guard) {
      guard.markConsumed();
    }
  }, [clearTimers]);

  const stopSession = useCallback(() => {
    teardownConnections(true);
    guardRef.current = null;
    setQrDataUrl('');
    setMobileUrl('');
    setProgress(null);
    setErrorMessage('');
    setReceivedFileNames([]);
    setRemainingMs(SESSION_TTL_MS);
    setStatus('idle');
  }, [teardownConnections]);

  const startSession = useCallback(async () => {
    teardownConnections(false);
    setErrorMessage('');
    setReceivedFileNames([]);
    setProgress(null);
    setQrDataUrl('');
    setMobileUrl('');

    if (!isSignalingConfigured()) {
      trackQrEvent('qr_file_upload_failed', { reason: 'unconfigured' });
      setStatus('unconfigured');
      setErrorMessage(
        'Mobile QR transfer requires Supabase Realtime signaling credentials (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY). No files are ever stored in Supabase.'
      );
      return;
    }

    setStatus('initializing');

    const guard = new DesktopSessionGuard({
      ttlMs: SESSION_TTL_MS,
      maxFiles: multiple ? MAX_BATCH_FILES : 1,
      acceptedKinds,
    });
    guardRef.current = guard;
    setRemainingMs(SESSION_TTL_MS);

    try {
      const origin = window.location.origin;
      const url = buildMobileUploadUrl(origin, {
        sessionId: guard.sessionId,
        token: guard.token,
        expiresAt: guard.expiresAt,
        acceptedKinds,
        multiple,
        toolLabel,
      });

      const qr = await QRCode.toDataURL(url, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 280,
        color: {
          dark: '#101B3D',
          light: '#FFFFFF',
        },
      });

      if (!mountedRef.current || guardRef.current !== guard) return;
      setMobileUrl(url);
      setQrDataUrl(qr);

      const channelName = await deriveChannelName(guard.token);
      const client = getSupabaseSignalingClient();
      const channel = client.channel(channelName, {
        config: {
          broadcast: { self: false, ack: false },
        },
      });
      channelRef.current = channel;

      let expectedFileCount = 1;
      let currentFile: IncomingFileBuffer | null = null;
      const completedFiles: File[] = [];

      const sendControl = (msg: ControlMessage) => {
        const dc = dcRef.current;
        if (dc && dc.readyState === 'open') {
          dc.send(JSON.stringify(msg));
        }
      };

      const sendSignal = async (payload: SignalingEnvelope) => {
        const ch = channelRef.current;
        if (!ch) return;
        await ch.send({
          type: 'broadcast',
          event: 'signal',
          payload,
        });
      };

      const failSession = (
        message: string,
        reason: NonNullable<QrAnalyticsParams['reason']> = 'unknown'
      ) => {
        if (!mountedRef.current || guardRef.current !== guard) return;
        trackQrEvent('qr_file_upload_failed', { reason });
        completedFiles.length = 0;
        currentFile = null;
        teardownConnections(false);
        setErrorMessage(message);
        setProgress(null);
        setStatus('error');
      };

      const recordActivity = (notifyMobile = false) => {
        if (guard.isConsumed || guard.isExpired()) return;
        const now = Date.now();
        guard.recordActivity(now);
        const left = guard.remainingIdleMs(now);
        setRemainingMs(left);
        if (notifyMobile && now - lastKeepaliveSentRef.current >= 3000) {
          lastKeepaliveSentRef.current = now;
          sendControl({ type: 'keepalive', remainingMs: left });
        }
      };

      const handleControlMessage = async (msg: ControlMessage) => {
        if (guard.isExpired()) {
          trackQrEvent('qr_file_upload_failed', { reason: 'expired' });
          sendControl({ type: 'abort', error: 'Session closed after 5 minutes of inactivity.' });
          teardownConnections(true, 'inactivity');
          setStatus('expired');
          setErrorMessage('Session closed after 5 minutes of inactivity. Generate a new QR code to retry.');
          return;
        }

        if (msg.type === 'activity') {
          recordActivity(true);
          return;
        }

        if (msg.type === 'keepalive') {
          return;
        }

        recordActivity(false);

        if (msg.type === 'batch-start') {
          if (msg.fileCount > guard.maxFiles) {
            sendControl({
              type: 'abort',
              error: `This tool accepts at most ${guard.maxFiles} ${guard.maxFiles === 1 ? 'file' : 'files'} per transfer.`,
            });
            return;
          }
          expectedFileCount = msg.fileCount;
          completedFiles.length = 0;
          currentFile = null;
          setStatus('receiving');
          return;
        }

        if (msg.type === 'file-start') {
          const validation = validateTransferFileMetadata(
            { name: msg.name, size: msg.size, type: msg.mimeType },
            guard.acceptedKinds
          );
          if (!validation.valid || !validation.kind || !validation.safeName || !validation.canonicalMime) {
            sendControl({
              type: 'file-ack',
              index: msg.index,
              ok: false,
              error: validation.error ?? 'File validation failed.',
            });
            return;
          }
          currentFile = {
            index: msg.index,
            name: validation.safeName,
            canonicalMime: validation.canonicalMime,
            kind: validation.kind,
            expectedSize: msg.size,
            expectedSha256: msg.sha256,
            chunks: [],
            receivedBytes: 0,
          };
          setStatus('receiving');
          setProgress({
            fileIndex: msg.index + 1,
            fileCount: expectedFileCount,
            fileName: validation.safeName,
            receivedBytes: 0,
            totalBytes: msg.size,
            percent: 0,
          });
          return;
        }

        if (msg.type === 'file-end') {
          const target = currentFile;
          if (!target || target.index !== msg.index) {
            sendControl({
              type: 'file-ack',
              index: msg.index,
              ok: false,
              error: 'Transfer framing mismatch.',
            });
            return;
          }

          if (target.receivedBytes !== target.expectedSize) {
            currentFile = null;
            sendControl({
              type: 'file-ack',
              index: msg.index,
              ok: false,
              error: 'Incomplete file received. Please retry.',
            });
            return;
          }

          const merged = new Uint8Array(target.receivedBytes);
          let offset = 0;
          for (const chunk of target.chunks) {
            merged.set(chunk, offset);
            offset += chunk.byteLength;
          }
          target.chunks = [];

          if (!validateMagicBytes(merged, target.kind)) {
            currentFile = null;
            sendControl({
              type: 'file-ack',
              index: msg.index,
              ok: false,
              error: `${target.name} failed file signature verification.`,
            });
            return;
          }

          const actualSha = await computeFileSha256(merged);
          if (actualSha !== target.expectedSha256) {
            currentFile = null;
            sendControl({
              type: 'file-ack',
              index: msg.index,
              ok: false,
              error: `${target.name} failed integrity verification (checksum mismatch).`,
            });
            return;
          }

          const fileObj = new File([merged.buffer], target.name, {
            type: target.canonicalMime,
            lastModified: Date.now(),
          });
          completedFiles.push(fileObj);
          currentFile = null;
          sendControl({ type: 'file-ack', index: msg.index, ok: true });
          return;
        }

        if (msg.type === 'batch-end') {
          if (completedFiles.length === 0) {
            sendControl({ type: 'batch-ack', ok: false, error: 'No valid files received.' });
            failSession('No valid files were received from the mobile device.');
            return;
          }

          const delivered = [...completedFiles];
          const names = delivered.map((f) => f.name);
          completedFiles.length = 0;
          sendControl({ type: 'batch-ack', ok: true });

          // Hand off File objects directly to the tool's existing upload handler.
          trackQrEvent('qr_file_upload_success', { file_count: delivered.length });
          onFilesReceivedRef.current(delivered);
          setReceivedFileNames(names);
          setProgress(null);
          setStatus('success');

          // Allow the final ACK frame to flush briefly before tearing down WebRTC & signaling.
          window.setTimeout(() => {
            if (guardRef.current === guard) {
              teardownConnections(true);
            }
          }, 350);
          return;
        }

        if (msg.type === 'abort') {
          failSession(
            msg.error || 'Transfer was cancelled by the mobile device.',
            'validation_or_transfer'
          );
        }
      };

      const startWebRtcOffer = async (peerId: string) => {
        const pc = new RTCPeerConnection({ iceServers: FREE_STUN_ICE_SERVERS });
        pcRef.current = pc;
        pendingIceRef.current = [];
        remoteDescSetRef.current = false;

        const desktopProof = await computeDesktopProof(
          guard.desktopSecret,
          guard.sessionId,
          peerId
        );

        const dc = pc.createDataChannel('tm-file-transfer', { ordered: true });
        dc.binaryType = 'arraybuffer';
        dcRef.current = dc;

        dc.onopen = () => {
          if (!mountedRef.current || guardRef.current !== guard) return;
          if (iceTimeoutRef.current !== null) {
            window.clearTimeout(iceTimeoutRef.current);
            iceTimeoutRef.current = null;
          }
          trackQrEvent('qr_mobile_scan_connected', { source: 'webrtc_datachannel' });
          setStatus('connected');
        };

        dc.onmessage = (event) => {
          if (guard.isExpired()) return;
          if (typeof event.data === 'string') {
            const parsed = parseControlMessage(event.data);
            if (parsed) void handleControlMessage(parsed);
            return;
          }
          if (event.data instanceof ArrayBuffer && currentFile) {
            const now = Date.now();
            if (now - lastChunkActivityRef.current >= 1000) {
              lastChunkActivityRef.current = now;
              recordActivity(false);
            }
            const chunk = new Uint8Array(event.data);
            if (
              currentFile.receivedBytes + chunk.byteLength > currentFile.expectedSize ||
              currentFile.receivedBytes + chunk.byteLength > MAX_TRANSFER_BYTES
            ) {
              currentFile = null;
              sendControl({
                type: 'abort',
                error: 'Incoming data exceeded declared file size.',
              });
              failSession(
                'Transfer rejected: incoming data exceeded maximum allowed size.',
                'validation_or_transfer'
              );
              return;
            }
            currentFile.chunks.push(chunk);
            currentFile.receivedBytes += chunk.byteLength;
            setProgress({
              fileIndex: currentFile.index + 1,
              fileCount: expectedFileCount,
              fileName: currentFile.name,
              receivedBytes: currentFile.receivedBytes,
              totalBytes: currentFile.expectedSize,
              percent: Math.min(
                100,
                Math.round((currentFile.receivedBytes / currentFile.expectedSize) * 100)
              ),
            });
          }
        };

        dc.onclose = () => {
          if (!mountedRef.current || guardRef.current !== guard) return;
          if (!guard.isConsumed && currentFile) {
            failSession(
              'Connection closed before the file finished transferring. Please retry.',
              'webrtc_timeout_or_network'
            );
          }
        };

        dc.onerror = () => {
          if (!mountedRef.current || guardRef.current !== guard) return;
          if (!guard.isConsumed) {
            failSession(
              'Direct peer-to-peer connection encountered an error. Please retry.',
              'webrtc_timeout_or_network'
            );
          }
        };

        pc.onicecandidate = (event) => {
          if (!event.candidate || !guard.activePeerId || guard.isConsumed) return;
          void sendSignal({
            type: 'rtc-ice',
            sessionId: guard.sessionId,
            peerId: guard.activePeerId,
            desktopProof,
            candidate: event.candidate.toJSON(),
          });
        };

        pc.onconnectionstatechange = () => {
          if (!mountedRef.current || guardRef.current !== guard || guard.isConsumed) return;
          if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
            failSession(
              'Direct peer-to-peer connection failed (possibly blocked by a strict network or firewall). No file was uploaded to any server.',
              'webrtc_timeout_or_network'
            );
          }
        };

        iceTimeoutRef.current = window.setTimeout(() => {
          if (!mountedRef.current || guardRef.current !== guard || guard.isConsumed) return;
          if (!dcRef.current || dcRef.current.readyState !== 'open') {
            failSession(
              'Could not establish a direct WebRTC connection between your phone and computer. Restrictive Wi-Fi/mobile networks may block peer-to-peer transfers.',
              'webrtc_timeout_or_network'
            );
          }
        }, ICE_CONNECT_TIMEOUT_MS);

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        await sendSignal({
          type: 'desktop-ready',
          sessionId: guard.sessionId,
          peerId,
          desktopProof,
        });

        await sendSignal({
          type: 'rtc-offer',
          sessionId: guard.sessionId,
          peerId,
          desktopProof,
          sdp: pc.localDescription ?? offer,
        });
      };

      channel.on('broadcast', { event: 'signal' }, async ({ payload }) => {
        if (!mountedRef.current || guardRef.current !== guard || !payload || typeof payload !== 'object') {
          return;
        }
        const env = payload as SignalingEnvelope;
        if (typeof env.type !== 'string' || typeof env.sessionId !== 'string' || typeof env.peerId !== 'string') {
          return;
        }

        if (env.type === 'mobile-hello') {
          if (!env.tokenProof) return;
          const decision = await guard.authorizeMobileHello({
            sessionId: env.sessionId,
            peerId: env.peerId,
            tokenProof: env.tokenProof,
          });
          if (!decision.allowed) {
            await sendSignal({
              type: 'session-rejected',
              sessionId: guard.sessionId,
              peerId: env.peerId,
              reason: decision.reason,
            });
            return;
          }
          setStatus('connecting');
          await startWebRtcOffer(env.peerId);
          return;
        }

        if (!env.tokenProof) return;
        const auth = await guard.authorizePairedSignal({
          sessionId: env.sessionId,
          peerId: env.peerId,
          tokenProof: env.tokenProof,
        });
        if (!auth.allowed) {
          return;
        }

        const pc = pcRef.current;
        if (!pc) return;

        if (env.type === 'rtc-answer' && env.sdp) {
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
          return;
        }

        if (env.type === 'rtc-ice' && env.candidate) {
          if (!remoteDescSetRef.current) {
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
        if (!mountedRef.current || guardRef.current !== guard) return;
        if (subStatus === 'SUBSCRIBED') {
          trackQrEvent('qr_session_created', { source: 'desktop_modal' });
          setStatus('waiting');
        } else if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT') {
          failSession(
            'Could not connect to temporary Supabase Realtime signaling channel. Check your configuration and network.',
            'signaling_error'
          );
        }
      });

      // Authoritative rolling 5-minute inactivity countdown and automatic expiry cleanup.
      timerRef.current = window.setInterval(() => {
        if (!mountedRef.current || guardRef.current !== guard) return;
        const left = guard.remainingIdleMs();
        if (left <= 0) {
          trackQrEvent('qr_file_upload_failed', { reason: 'expired' });
          setRemainingMs(0);
          teardownConnections(true, 'inactivity');
          setStatus('expired');
          setErrorMessage('Session closed after 5 minutes of inactivity. Generate a new QR code to try again.');
        } else {
          setRemainingMs(left);
        }
      }, 1000);
    } catch (err) {
      if (!mountedRef.current || guardRef.current !== guard) return;
      trackQrEvent('qr_file_upload_failed', { reason: 'unknown' });
      teardownConnections(false);
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Unable to start mobile upload session.');
    }
  }, [acceptedKinds, multiple, toolLabel, teardownConnections]);

  // Reset the 5-minute inactivity countdown whenever the user interacts on the website.
  useEffect(() => {
    const active =
      status === 'initializing' ||
      status === 'waiting' ||
      status === 'connecting' ||
      status === 'connected' ||
      status === 'receiving';
    if (!active) return;

    const handleUserActivity = () => {
      const guard = guardRef.current;
      if (!guard || guard.isConsumed) return;
      if (guard.isExpired()) {
        trackQrEvent('qr_file_upload_failed', { reason: 'expired' });
        setRemainingMs(0);
        teardownConnections(true, 'inactivity');
        setStatus('expired');
        setErrorMessage('Session closed after 5 minutes of inactivity. Generate a new QR code to try again.');
        return;
      }
      const now = Date.now();
      guard.recordActivity(now);
      const left = guard.remainingIdleMs(now);
      setRemainingMs(left);

      const dc = dcRef.current;
      if (dc && dc.readyState === 'open' && now - lastKeepaliveSentRef.current >= 3000) {
        lastKeepaliveSentRef.current = now;
        dc.send(JSON.stringify({ type: 'keepalive', remainingMs: left }));
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      const guard = guardRef.current;
      if (!guard || guard.isConsumed) return;
      const left = guard.remainingIdleMs();
      if (left <= 0) {
        trackQrEvent('qr_file_upload_failed', { reason: 'expired' });
        setRemainingMs(0);
        teardownConnections(true, 'inactivity');
        setStatus('expired');
        setErrorMessage('Session closed after 5 minutes of inactivity. Generate a new QR code to try again.');
      } else {
        setRemainingMs(left);
      }
    };

    const detach = attachUserActivityListeners(handleUserActivity);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      detach();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [status, teardownConnections]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      teardownConnections(true);
    };
  }, [teardownConnections]);

  return {
    status,
    qrDataUrl,
    mobileUrl,
    remainingMs,
    errorMessage,
    receivedFileNames,
    progress,
    isConfigured: isSignalingConfigured(),
    startSession,
    stopSession,
  };
}
