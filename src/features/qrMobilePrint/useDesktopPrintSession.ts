import type { RealtimeChannel } from '@supabase/supabase-js';
import QRCode from 'qrcode';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FREE_STUN_ICE_SERVERS,
  getSupabaseSignalingClient,
  isSignalingConfigured,
} from '../mobileTransfer/config';
import { attachUserActivityListeners } from '../mobileTransfer/inactivity';
import {
  buildMobilePrintUrl,
  computeDesktopProof,
  computeFileSha256,
  derivePrintChannelName,
  parsePrintControlMessage,
  PRINT_ICE_TIMEOUT_MS,
  PRINT_MAX_BATCH_FILES,
  PRINT_MAX_FILE_BYTES,
  PRINT_SESSION_TTL_MS,
  PrintSessionGuard,
  type PrintControlMessage,
  type PrintSignalEnvelope,
  validatePrintFileMetadata,
  validatePrintMagicBytes,
} from './printProtocol';
import type { PrintDocKind } from './types';

export type DesktopPrintStatus =
  | 'idle'
  | 'unconfigured'
  | 'initializing'
  | 'waiting'
  | 'connecting'
  | 'connected'
  | 'receiving'
  | 'expired'
  | 'error';

export interface DesktopPrintProgress {
  fileIndex: number;
  fileCount: number;
  fileName: string;
  receivedBytes: number;
  totalBytes: number;
  percent: number;
}

interface IncomingBuffer {
  index: number;
  name: string;
  canonicalMime: string;
  kind: PrintDocKind;
  expectedSize: number;
  expectedSha256: string;
  chunks: Uint8Array[];
  receivedBytes: number;
}

export function useDesktopPrintSession(onFilesReceived: (files: File[]) => void) {
  const [status, setStatus] = useState<DesktopPrintStatus>('idle');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [mobileUrl, setMobileUrl] = useState('');
  const [remainingMs, setRemainingMs] = useState(PRINT_SESSION_TTL_MS);
  const [errorMessage, setErrorMessage] = useState('');
  const [progress, setProgress] = useState<DesktopPrintProgress | null>(null);
  const [totalReceivedCount, setTotalReceivedCount] = useState(0);

  const guardRef = useRef<PrintSessionGuard | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const timerRef = useRef<number | null>(null);
  const iceTimeoutRef = useRef<number | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const remoteDescSetRef = useRef(false);
  const mountedRef = useRef(true);
  const lastKeepaliveSentRef = useRef(0);
  const lastChunkActivityRef = useRef(0);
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

  const teardown = useCallback(
    (notifyPeer = false, reason?: string) => {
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
          // Ignore close errors.
        }
      }

      const pc = pcRef.current;
      pcRef.current = null;
      if (pc) {
        pc.onicecandidate = null;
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
      const guard = guardRef.current;
      channelRef.current = null;

      if (ch) {
        if (notifyPeer && guard?.activePeerId) {
          const msg: PrintSignalEnvelope = {
            type: 'session-closed',
            sessionId: guard.sessionId,
            peerId: guard.activePeerId,
            ...(reason ? { reason } : {}),
          };
          void ch.send({ type: 'broadcast', event: 'print-signal', payload: msg });
        }
        try {
          const client = getSupabaseSignalingClient();
          void ch.unsubscribe().finally(() => {
            void client.removeChannel(ch);
          });
        } catch {
          // Ignore when unconfigured.
        }
      }

      guard?.close();
    },
    [clearTimers]
  );

  const stopSession = useCallback(() => {
    teardown(true);
    guardRef.current = null;
    setQrDataUrl('');
    setMobileUrl('');
    setProgress(null);
    setErrorMessage('');
    setRemainingMs(PRINT_SESSION_TTL_MS);
    setTotalReceivedCount(0);
    setStatus('idle');
  }, [teardown]);

  const startSession = useCallback(async () => {
    teardown(false);
    setErrorMessage('');
    setProgress(null);
    setQrDataUrl('');
    setMobileUrl('');
    setTotalReceivedCount(0);

    if (!isSignalingConfigured()) {
      setStatus('unconfigured');
      setErrorMessage(
        'Live mobile QR pairing requires Supabase Realtime signaling (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY). You can still add and print documents directly from this computer below.'
      );
      return;
    }

    setStatus('initializing');
    const guard = new PrintSessionGuard(PRINT_SESSION_TTL_MS);
    guardRef.current = guard;
    setRemainingMs(PRINT_SESSION_TTL_MS);

    try {
      const origin = window.location.origin;
      const url = buildMobilePrintUrl(origin, {
        sessionId: guard.sessionId,
        token: guard.token,
        expiresAt: guard.expiresAt,
      });

      const qr = await QRCode.toDataURL(url, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 320,
        color: {
          dark: '#101B3D',
          light: '#FFFFFF',
        },
      });

      if (!mountedRef.current || guardRef.current !== guard) return;
      setMobileUrl(url);
      setQrDataUrl(qr);

      const channelName = await derivePrintChannelName(guard.token);
      const client = getSupabaseSignalingClient();
      const channel = client.channel(channelName, {
        config: { broadcast: { self: false, ack: false } },
      });
      channelRef.current = channel;

      let expectedFileCount = 1;
      let currentFile: IncomingBuffer | null = null;
      const batchFiles: File[] = [];

      const sendControl = (msg: PrintControlMessage) => {
        const dc = dcRef.current;
        if (dc && dc.readyState === 'open') {
          dc.send(JSON.stringify(msg));
        }
      };

      const sendSignal = async (payload: PrintSignalEnvelope) => {
        const ch = channelRef.current;
        if (!ch) return;
        await ch.send({ type: 'broadcast', event: 'print-signal', payload });
      };

      const fail = (message: string) => {
        if (!mountedRef.current || guardRef.current !== guard) return;
        batchFiles.length = 0;
        currentFile = null;
        teardown(false);
        setErrorMessage(message);
        setProgress(null);
        setStatus('error');
      };

      const recordActivity = (notifyMobile = false) => {
        if (guard.isClosed || guard.isExpired()) return;
        const now = Date.now();
        guard.recordActivity(now);
        const left = guard.remainingIdleMs(now);
        setRemainingMs(left);
        if (notifyMobile && now - lastKeepaliveSentRef.current >= 3000) {
          lastKeepaliveSentRef.current = now;
          sendControl({ type: 'keepalive', remainingMs: left });
        }
      };

      const handleControl = async (msg: PrintControlMessage) => {
        if (guard.isExpired()) {
          sendControl({ type: 'abort', error: 'Print session closed after 5 minutes of inactivity.' });
          teardown(true, 'inactivity');
          setStatus('expired');
          setErrorMessage('QR session closed after 5 minutes of inactivity. Generate a new QR code to continue.');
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
          if (msg.fileCount > PRINT_MAX_BATCH_FILES) {
            sendControl({
              type: 'abort',
              error: `At most ${PRINT_MAX_BATCH_FILES} files can be sent per upload batch.`,
            });
            return;
          }
          expectedFileCount = msg.fileCount;
          batchFiles.length = 0;
          currentFile = null;
          setStatus('receiving');
          return;
        }

        if (msg.type === 'file-start') {
          const check = validatePrintFileMetadata({
            name: msg.name,
            size: msg.size,
            type: msg.mimeType,
          });
          if (!check.valid || !check.kind || !check.safeName || !check.canonicalMime) {
            sendControl({
              type: 'file-ack',
              index: msg.index,
              ok: false,
              error: check.error ?? 'File validation failed.',
            });
            return;
          }
          currentFile = {
            index: msg.index,
            name: check.safeName,
            canonicalMime: check.canonicalMime,
            kind: check.kind,
            expectedSize: msg.size,
            expectedSha256: msg.sha256,
            chunks: [],
            receivedBytes: 0,
          };
          setStatus('receiving');
          setProgress({
            fileIndex: msg.index + 1,
            fileCount: expectedFileCount,
            fileName: check.safeName,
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

          if (!validatePrintMagicBytes(merged, target.name, target.kind)) {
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
              error: `${target.name} failed integrity verification (SHA-256 mismatch).`,
            });
            return;
          }

          const receivedFile = new File([merged.buffer], target.name, {
            type: target.canonicalMime,
            lastModified: Date.now(),
          });
          batchFiles.push(receivedFile);
          currentFile = null;
          sendControl({ type: 'file-ack', index: msg.index, ok: true });
          return;
        }

        if (msg.type === 'batch-end') {
          if (batchFiles.length === 0) {
            sendControl({ type: 'batch-ack', ok: false, error: 'No valid files received.' });
            setStatus('connected');
            setProgress(null);
            return;
          }
          const delivered = [...batchFiles];
          batchFiles.length = 0;
          sendControl({ type: 'batch-ack', ok: true });

          onFilesReceivedRef.current(delivered);
          setTotalReceivedCount((prev) => prev + delivered.length);
          setProgress(null);
          // Stay connected so the phone can tap "Upload More Documents" seamlessly!
          setStatus('connected');
          return;
        }

        if (msg.type === 'abort') {
          currentFile = null;
          batchFiles.length = 0;
          setProgress(null);
          setErrorMessage(msg.error || 'Transfer aborted by mobile device.');
          setStatus('connected');
        }
      };

      const startOffer = async (peerId: string) => {
        const pc = new RTCPeerConnection({ iceServers: FREE_STUN_ICE_SERVERS });
        pcRef.current = pc;
        pendingIceRef.current = [];
        remoteDescSetRef.current = false;

        const desktopProof = await computeDesktopProof(
          guard.desktopSecret,
          guard.sessionId,
          peerId
        );

        const dc = pc.createDataChannel('tm-print-transfer', { ordered: true });
        dc.binaryType = 'arraybuffer';
        dcRef.current = dc;

        dc.onopen = () => {
          if (!mountedRef.current || guardRef.current !== guard) return;
          if (iceTimeoutRef.current !== null) {
            window.clearTimeout(iceTimeoutRef.current);
            iceTimeoutRef.current = null;
          }
          setErrorMessage('');
          setStatus('connected');
        };

        dc.onmessage = (event) => {
          if (guard.isExpired()) return;
          if (typeof event.data === 'string') {
            const parsed = parsePrintControlMessage(event.data);
            if (parsed) void handleControl(parsed);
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
              currentFile.receivedBytes + chunk.byteLength > PRINT_MAX_FILE_BYTES
            ) {
              currentFile = null;
              sendControl({ type: 'abort', error: 'Incoming data exceeded declared file size.' });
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
          if (!mountedRef.current || guardRef.current !== guard || guard.isClosed) return;
          if (currentFile) {
            setProgress(null);
            currentFile = null;
          }
          // Return to waiting state if mobile tab closed before expiry
          setStatus('waiting');
        };

        dc.onerror = () => {
          if (!mountedRef.current || guardRef.current !== guard || guard.isClosed) return;
          fail('Direct peer-to-peer connection encountered an error. Generate a new QR code to retry.');
        };

        pc.onicecandidate = (ev) => {
          if (!ev.candidate || !guard.activePeerId || guard.isClosed) return;
          void sendSignal({
            type: 'rtc-ice',
            sessionId: guard.sessionId,
            peerId: guard.activePeerId,
            desktopProof,
            candidate: ev.candidate.toJSON(),
          });
        };

        pc.onconnectionstatechange = () => {
          if (!mountedRef.current || guardRef.current !== guard || guard.isClosed) return;
          if (pc.connectionState === 'failed') {
            fail(
              'Direct peer-to-peer link failed (may be blocked by a strict firewall or cellular NAT). You can also add files directly from this computer.'
            );
          }
        };

        iceTimeoutRef.current = window.setTimeout(() => {
          if (!mountedRef.current || guardRef.current !== guard || guard.isClosed) return;
          if (!dcRef.current || dcRef.current.readyState !== 'open') {
            fail(
              'Could not establish a direct WebRTC connection between your phone and computer. Check both devices’ networks and try again.'
            );
          }
        }, PRINT_ICE_TIMEOUT_MS);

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

      channel.on('broadcast', { event: 'print-signal' }, async ({ payload }) => {
        if (!mountedRef.current || guardRef.current !== guard || !payload || typeof payload !== 'object') {
          return;
        }
        const env = payload as PrintSignalEnvelope;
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
          await startOffer(env.peerId);
          return;
        }

        if (!env.tokenProof) return;
        const ok = await guard.authorizePairedSignal({
          sessionId: env.sessionId,
          peerId: env.peerId,
          tokenProof: env.tokenProof,
        });
        if (!ok) return;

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
              // Ignore stale candidates.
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
              // Ignore stale candidates.
            }
          }
        }
      });

      channel.subscribe((subStatus) => {
        if (!mountedRef.current || guardRef.current !== guard) return;
        if (subStatus === 'SUBSCRIBED') {
          setStatus('waiting');
        } else if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT') {
          fail('Unable to connect to temporary Supabase Realtime signaling channel.');
        }
      });

      timerRef.current = window.setInterval(() => {
        if (!mountedRef.current || guardRef.current !== guard) return;
        const left = guard.remainingIdleMs();
        if (left <= 0) {
          setRemainingMs(0);
          teardown(true, 'inactivity');
          setStatus('expired');
          setErrorMessage('QR session closed after 5 minutes of inactivity. Generate a new QR code to continue.');
        } else {
          setRemainingMs(left);
        }
      }, 1000);
    } catch (err) {
      if (!mountedRef.current || guardRef.current !== guard) return;
      teardown(false);
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Unable to start print session.');
    }
  }, [teardown]);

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
      if (!guard || guard.isClosed) return;
      if (guard.isExpired()) {
        setRemainingMs(0);
        teardown(true, 'inactivity');
        setStatus('expired');
        setErrorMessage('QR session closed after 5 minutes of inactivity. Generate a new QR code to continue.');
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
      if (!guard || guard.isClosed) return;
      const left = guard.remainingIdleMs();
      if (left <= 0) {
        setRemainingMs(0);
        teardown(true, 'inactivity');
        setStatus('expired');
        setErrorMessage('QR session closed after 5 minutes of inactivity. Generate a new QR code to continue.');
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
  }, [status, teardown]);

  useEffect(() => {
    mountedRef.current = true;
    const handleUnload = () => teardown(true);
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
    return () => {
      mountedRef.current = false;
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
      teardown(true);
    };
  }, [teardown]);

  return {
    status,
    qrDataUrl,
    mobileUrl,
    remainingMs,
    errorMessage,
    progress,
    totalReceivedCount,
    isConfigured: isSignalingConfigured(),
    startSession,
    stopSession,
  };
}
