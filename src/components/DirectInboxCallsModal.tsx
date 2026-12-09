import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Briefcase,
  Globe,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Send,
  ShieldCheck,
  Users,
  Video,
  Volume2,
  X,
  Lock,
  Unlock,
  UserCheck,
  UserX,
  AlertCircle,
} from "lucide-react";
import { GLOBAL_LANGUAGES } from "../data/tavisData";
import { formatMoney } from "../data/currencies";
import { DirectMessageItem } from "../types/user";
import { EscrowTargetItem } from "./EscrowCheckoutModal";

interface DirectInboxCallsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userUid: string;
  userName: string;
  targetLanguage: string;
  currencyCode: string;
  onOpenEscrow: (item: EscrowTargetItem) => void;
  onStartCall?: (isVideo: boolean, peerName: string) => void;
  initialRoomId?: string;
  initialPartner?: { name: string; handle: string; role: string; language: string } | null;
}

interface RoomPeerInfo {
  peerId: string;
  displayName: string;
  language: string;
}

const PRESET_ROOMS = [
  { id: "tavis-workers-dispatch", label: "Workers Direct Dispatch" },
  { id: "tavis-factory-rfq", label: "Global Factory Wholesale" },
  { id: "tavis-shopkeeper-desk", label: "Shopkeepers & Resellers" },
  { id: "tavis-library-scholars", label: "Authors & Teachers Room" },
];

const ROOM_PARTNER_DESK: Record<
  string,
  { name: string; role: string; language: string; avatarBg: string }
> = {
  "tavis-workers-dispatch": {
    name: "Bilal Ahmed (Karachi Dispatch Lead)",
    role: "Verified Solar & Electrical Crew",
    language: "Urdu",
    avatarBg: "bg-emerald-600",
  },
  "tavis-factory-rfq": {
    name: "Chen Wei (Shenzhen Export Desk)",
    role: "Direct Factory Wholesale Manager",
    language: "Chinese (Mandarin)",
    avatarBg: "bg-amber-500",
  },
  "tavis-shopkeeper-desk": {
    name: "Amina Okafor (Nairobi Retail Hub)",
    role: "VIP Storefront & Reseller Lead",
    language: "English",
    avatarBg: "bg-sky-500",
  },
  "tavis-library-scholars": {
    name: "Dr. Tariq Al-Mansoor (Library Desk)",
    role: "Global Curriculum & Books Author",
    language: "Arabic",
    avatarBg: "bg-indigo-600",
  },
};

const INBOX_STORAGE_KEY = "tavis_inbox_threads_v1";

function buildInitialRoomThreads(): Record<string, DirectMessageItem[]> {
  const now = Date.now();
  return {
    "tavis-workers-dispatch": [
      {
        id: "seed_w_1",
        roomId: "tavis-workers-dispatch",
        senderUid: "partner_bilal",
        senderName: "Bilal Ahmed",
        senderLanguage: "Urdu",
        originalText: "Assalam-o-Alaikum! Humari certified solar & electrical team site inspection aur aaj ke dispatch ke liye ready hai.",
        translatedText: "Peace be upon you! Our certified solar & electrical crew is ready for site inspection and today's dispatch.",
        targetLanguage: "English",
        offerPriceUsd: 45,
        createdAtMs: now - 180000,
      },
    ],
    "tavis-factory-rfq": [
      {
        id: "seed_f_1",
        roomId: "tavis-factory-rfq",
        senderUid: "partner_chen",
        senderName: "Chen Wei",
        senderLanguage: "Chinese (Mandarin)",
        originalText: "您好！深圳直供车间现货充足，支持100% Safe Escrow担保发货。",
        translatedText: "Hello! Shenzhen direct factory workshop has ready stock and supports 100% Safe Escrow protected shipping.",
        targetLanguage: "English",
        offerPriceUsd: 180,
        createdAtMs: now - 240000,
      },
    ],
    "tavis-shopkeeper-desk": [
      {
        id: "seed_s_1",
        roomId: "tavis-shopkeeper-desk",
        senderUid: "partner_amina",
        senderName: "Amina Okafor",
        senderLanguage: "English",
        originalText: "Welcome! Resellers can pick factory catalog items with $0 inventory cost — drop your city to sync local delivery.",
        translatedText: "Welcome! Resellers can pick factory catalog items with $0 inventory cost — drop your city to sync local delivery.",
        targetLanguage: "Urdu",
        offerPriceUsd: 35,
        createdAtMs: now - 150000,
      },
    ],
    "tavis-library-scholars": [
      {
        id: "seed_l_1",
        roomId: "tavis-library-scholars",
        senderUid: "partner_tariq",
        senderName: "Dr. Tariq Al-Mansoor",
        senderLanguage: "Arabic",
        originalText: "أهلاً بكم في مكتبة تافيس العالمية. يمكنكم طلب الترجمة الفورية أو نشر الكتب التعليمية هنا.",
        translatedText: "Welcome to TAVIS Global Library. You can request instant translation or publish study editions here.",
        targetLanguage: "English",
        createdAtMs: now - 120000,
      },
    ],
  };
}

function loadStoredThreads(): Record<string, DirectMessageItem[]> {
  const defaults = buildInitialRoomThreads();
  if (typeof window === "undefined") return defaults;
  try {
    const raw = window.localStorage.getItem(INBOX_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Record<string, DirectMessageItem[]>;
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

export const DirectInboxCallsModal: React.FC<DirectInboxCallsModalProps> = ({
  isOpen,
  onClose,
  userUid,
  userName,
  targetLanguage,
  currencyCode,
  onOpenEscrow,
  onStartCall,
  initialRoomId,
  initialPartner,
}) => {
  const [roomId, setRoomId] = useState(initialRoomId || PRESET_ROOMS[0].id);
  const [customRoomInput, setCustomRoomInput] = useState("");
  const [recipientLanguage, setRecipientLanguage] = useState(
    targetLanguage === "Urdu" ? "English" : "Urdu"
  );
  const [inboxFolder, setInboxFolder] = useState<"direct" | "requests">("direct");
  const [selectedRequestId, setSelectedRequestId] = useState<string>("req_1");
  const [messageRequests, setMessageRequests] = useState([
    {
      id: "req_1",
      senderName: "Devi Sharma (Handcrafted Silk)",
      senderHandle: "@devi_handcraft",
      senderCity: "Mumbai",
      senderLanguage: "Hindi",
      lastMessage: "Namaste! Inquiring about high-volume scarf wholesale dispatch to India via Safe Escrow. Can we connect?",
      createdAtLabel: "15m ago",
    },
    {
      id: "req_2",
      senderName: "Alexandre Moreau (Luxe Paris)",
      senderHandle: "@alex_paris",
      senderCity: "Paris",
      senderLanguage: "French",
      lastMessage: "Bonjour, we would like to review catalog samples and arrange a direct live video verification.",
      createdAtLabel: "1h ago",
    },
  ]);
  const [wsStatus, setWsStatus] = useState<"connecting" | "connected" | "disconnected">("disconnected");
  const [peers, setPeers] = useState<RoomPeerInfo[]>([]);
  const [threadsByRoom, setThreadsByRoom] = useState<Record<string, DirectMessageItem[]>>(
    () => loadStoredThreads()
  );
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [offerUsd, setOfferUsd] = useState(45);
  const [sending, setSending] = useState(false);
  const [recordingMsgVoice, setRecordingMsgVoice] = useState(false);

  const handleAcceptRequest = (reqId: string) => {
    const found = messageRequests.find((r) => r.id === reqId);
    if (!found) return;
    setMessageRequests((prev) => prev.filter((r) => r.id !== reqId));
    setInboxFolder("direct");
    setRoomId(`desk-${found.senderHandle.replace("@", "")}`);
    setThreadsByRoom((prev) => ({
      ...prev,
      [`desk-${found.senderHandle.replace("@", "")}`]: [
        {
          id: `accepted_${Date.now()}`,
          roomId: `desk-${found.senderHandle.replace("@", "")}`,
          senderUid: found.senderHandle,
          senderName: found.senderName,
          senderLanguage: found.senderLanguage,
          originalText: found.lastMessage,
          translatedText: `[Auto-Translated] ${found.lastMessage}`,
          targetLanguage,
          createdAtMs: Date.now(),
        },
      ],
    }));
  };

  const handleDeclineRequest = (reqId: string) => {
    setMessageRequests((prev) => prev.filter((r) => r.id !== reqId));
    if (messageRequests.length <= 1) {
      setInboxFolder("direct");
    }
  };

  // HD Audio / Video Call & WebRTC State
  const [callActive, setCallActive] = useState(false);
  const [callIsVideo, setCallIsVideo] = useState(false);
  const [callMuted, setCallMuted] = useState(false);
  const [callSubtitles, setCallSubtitles] = useState<
    Array<{ id: string; speaker: string; original: string; translated: string }>
  >([]);
  const [capturingCallSpeech, setCapturingCallSpeech] = useState(false);
  const [translatingCallSpeech, setTranslatingCallSpeech] = useState(false);
  const [autoSpeakTranslations, setAutoSpeakTranslations] = useState(true);
  const [callNotice, setCallNotice] = useState<string | null>(null);

  const peerIdRef = useRef(
    `peer_${userUid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 12) || "tavis"}_${Math.random()
      .toString(36)
      .slice(2, 7)}`
  );
  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const msgRecorderRef = useRef<MediaRecorder | null>(null);
  const msgChunksRef = useRef<Blob[]>([]);
  const callRecorderRef = useRef<MediaRecorder | null>(null);
  const callChunksRef = useRef<Blob[]>([]);

  const speakTranslated = useCallback(
    (text: string) => {
      if (!autoSpeakTranslations || typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore TTS restrictions cleanly
      }
    },
    [autoSpeakTranslations]
  );

  const cleanupMediaAndRtc = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    setCallActive(false);
    setCapturingCallSpeech(false);
  }, []);

  const createPeerConnection = useCallback(
    (stream: MediaStream | null) => {
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });

      if (stream) {
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate && wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: "call:ice",
              candidate: ev.candidate,
            })
          );
        }
      };

      pc.ontrack = (ev) => {
        const [remoteStream] = ev.streams;
        if (!remoteStream) return;
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = remoteStream;
        }
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream;
        }
      };

      pcRef.current = pc;
      return pc;
    },
    []
  );

  // Connect WebSocket when modal is open or room changes
  useEffect(() => {
    if (!isOpen) return;

    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${proto}//${window.location.host}/ws`;
    setWsStatus("connecting");

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsStatus("connected");
      ws.send(
        JSON.stringify({
          type: "join",
          roomId,
          peerId: peerIdRef.current,
          displayName: userName,
          language: targetLanguage,
        })
      );
    };

    ws.onmessage = async (event) => {
      try {
        const payload = JSON.parse(String(event.data)) as Record<string, unknown>;
        const msgType = typeof payload.type === "string" ? payload.type : "";

        if (msgType === "presence" && Array.isArray(payload.peers)) {
          setPeers(payload.peers as RoomPeerInfo[]);
          return;
        }

        if (msgType === "chat:message" && payload.message) {
          const incomingMsg = payload.message as DirectMessageItem;
          const targetRoom = incomingMsg.roomId || roomId;
          setThreadsByRoom((prev) => {
            const list = prev[targetRoom] || [];
            if (list.some((m) => m.id === incomingMsg.id)) return prev;
            return { ...prev, [targetRoom]: [...list, incomingMsg] };
          });
          return;
        }

        if (msgType === "call:subtitle") {
          const original = String(payload.originalText || "");
          const translated = String(payload.translatedText || original);
          const speaker = String(payload.senderName || "Partner");
          if (original || translated) {
            setCallSubtitles((prev) => [
              ...prev.slice(-14),
              {
                id: `sub_${Date.now()}_${Math.random()}`,
                speaker,
                original,
                translated,
              },
            ]);
            speakTranslated(translated);
          }
          return;
        }

        if (msgType === "call:offer" && payload.sdp) {
          const wantsVideo = Boolean(payload.isVideo);
          setCallIsVideo(wantsVideo);
          setCallActive(true);
          setCallNotice(`Incoming HD ${wantsVideo ? "Video" : "Audio"} Call from ${String(payload.senderName || "Partner")}`);
          let stream: MediaStream | null = null;
          if (navigator.mediaDevices?.getUserMedia) {
            try {
              stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: wantsVideo });
              localStreamRef.current = stream;
              if (localVideoRef.current && wantsVideo) {
                localVideoRef.current.srcObject = stream;
              }
            } catch {
              stream = null;
            }
          }
          const pc = createPeerConnection(stream);
          await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp as RTCSessionDescriptionInit));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "call:answer", sdp: answer }));
          }
          return;
        }

        if (msgType === "call:answer" && payload.sdp && pcRef.current) {
          await pcRef.current.setRemoteDescription(
            new RTCSessionDescription(payload.sdp as RTCSessionDescriptionInit)
          );
          return;
        }

        if (msgType === "call:ice" && payload.candidate && pcRef.current) {
          try {
            await pcRef.current.addIceCandidate(
              new RTCIceCandidate(payload.candidate as RTCIceCandidateInit)
            );
          } catch {
            // Ignore late ICE candidates
          }
          return;
        }

        if (msgType === "call:end") {
          cleanupMediaAndRtc();
          setCallNotice("Call ended cleanly.");
        }
      } catch {
        // Ignore malformed frame
      }
    };

    ws.onerror = () => {
      setWsStatus("disconnected");
    };

    ws.onclose = () => {
      setWsStatus("disconnected");
    };

    return () => {
      cleanupMediaAndRtc();
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
      wsRef.current = null;
    };
  }, [isOpen, roomId, userName, targetLanguage, cleanupMediaAndRtc, createPeerConnection, speakTranslated]);

  // Persist Inbox threads locally
  useEffect(() => {
    try {
      window.localStorage.setItem(INBOX_STORAGE_KEY, JSON.stringify(threadsByRoom));
    } catch {
      // Ignore storage quota errors
    }
  }, [threadsByRoom]);

  const messages = useMemo(() => threadsByRoom[roomId] || [], [threadsByRoom, roomId]);

  const appendMessageToRoom = useCallback((targetRoomId: string, item: DirectMessageItem) => {
    setThreadsByRoom((prev) => {
      const existing = prev[targetRoomId] || [];
      if (existing.some((m) => m.id === item.id)) return prev;
      return { ...prev, [targetRoomId]: [...existing, item] };
    });
  }, []);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, partnerTyping]);

  useEffect(() => {
    if (!isOpen || !initialRoomId) return;
    setRoomId(initialRoomId);
    if (initialPartner?.language) {
      setRecipientLanguage(initialPartner.language);
    }
    setThreadsByRoom((prev) => {
      if (prev[initialRoomId]?.length) return prev;
      const partnerName = initialPartner?.name || "TAVIS VIP Creator";
      const partnerHandle = initialPartner?.handle || "";
      const greeting: DirectMessageItem = {
        id: `seed_dm_${initialRoomId}_${Date.now()}`,
        roomId: initialRoomId,
        senderUid: `creator_${initialRoomId}`,
        senderName: partnerHandle ? `${partnerName} (${partnerHandle})` : partnerName,
        senderLanguage: initialPartner?.language || "English",
        originalText: `Hello! Thanks for reaching out to ${partnerName}. Ask about collaborations, VIP trade deals, or 1-on-1 calls anytime.`,
        translatedText: `Hello! Thanks for reaching out to ${partnerName}. Ask about collaborations, VIP trade deals, or 1-on-1 calls anytime.`,
        targetLanguage,
        createdAtMs: Date.now(),
      };
      return { ...prev, [initialRoomId]: [greeting] };
    });
  }, [isOpen, initialRoomId, initialPartner, targetLanguage]);

  const activeRoomLabel = useMemo(() => {
    const preset = PRESET_ROOMS.find((r) => r.id === roomId)?.label;
    if (preset) return preset;
    if (initialPartner && initialRoomId === roomId) {
      return `${initialPartner.name} (${initialPartner.handle})`;
    }
    return `Room: ${roomId}`;
  }, [roomId, initialPartner, initialRoomId]);

  const activeDeskPartner = useMemo(() => {
    if (ROOM_PARTNER_DESK[roomId]) return ROOM_PARTNER_DESK[roomId];
    if (initialPartner && initialRoomId === roomId) {
      return {
        name: `${initialPartner.name} (${initialPartner.handle})`,
        role: initialPartner.role || "Verified TAVIS Creator",
        language: initialPartner.language || recipientLanguage,
        avatarBg: "bg-amber-500",
      };
    }
    return {
      name: `${activeRoomLabel} Partner`,
      role: "Verified Global Trade Desk",
      language: recipientLanguage,
      avatarBg: "bg-blue-600",
    };
  }, [roomId, activeRoomLabel, recipientLanguage, initialPartner, initialRoomId]);

  if (!isOpen) return null;

  const triggerSmartPartnerReply = async (
    sentText: string,
    targetRoomId: string,
    attachedOfferUsd?: number
  ) => {
    const otherPeers = peers.filter((p) => p.peerId !== peerIdRef.current);
    if (otherPeers.length > 0) return;

    setPartnerTyping(true);
    try {
      let partnerName = activeDeskPartner.name.split(" (")[0];
      let originalText = "";
      let translatedText = "";

      try {
        const res = await fetch("/api/ai/chat-reply", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userMessage: sentText,
            roomLabel: activeRoomLabel,
            partnerLanguage: recipientLanguage,
            userLanguage: targetLanguage,
          }),
        });
        const data = await res.json();
        if (res.ok && data.originalText) {
          partnerName = data.partnerName || partnerName;
          originalText = data.originalText;
          translatedText = data.translatedText || data.originalText;
        }
      } catch {
        // Offline / API fallback below
      }

      if (!originalText) {
        originalText = attachedOfferUsd
          ? `Received your ${formatMoney(attachedOfferUsd, currencyCode)} Safe Escrow offer in ${activeRoomLabel}. Ready for immediate dispatch or quick HD Audio/Video confirmation!`
          : `Thanks for reaching ${activeRoomLabel}! We reviewed "${sentText.slice(0, 60)}" and can confirm same-day Safe Escrow schedule or tap Audio/Video Call above.`;
        translatedText = originalText;
      }

      window.setTimeout(() => {
        const replyItem: DirectMessageItem = {
          id: `reply_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          roomId: targetRoomId,
          senderUid: `desk_${targetRoomId}`,
          senderName: partnerName,
          senderLanguage: recipientLanguage,
          originalText,
          translatedText,
          targetLanguage,
          createdAtMs: Date.now(),
        };
        appendMessageToRoom(targetRoomId, replyItem);
        setPartnerTyping(false);
      }, 650);
    } catch {
      setPartnerTyping(false);
    }
  };

  const translateAndSendMessage = async (
    rawText: string,
    attachedOfferUsd?: number
  ) => {
    const clean = rawText.trim();
    if (!clean) return;
    setSending(true);
    try {
      let translated = clean;
      try {
        const res = await fetch("/api/ai/call-translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: clean,
            targetLanguage: recipientLanguage,
          }),
        });
        const data = await res.json();
        if (res.ok && data.translatedText) {
          translated = data.translatedText;
        }
      } catch {
        // Fallback to raw text if offline/transient error
      }

      const item: DirectMessageItem = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        roomId,
        senderUid: userUid,
        senderName: userName,
        senderLanguage: targetLanguage,
        originalText: clean,
        translatedText: translated,
        targetLanguage: recipientLanguage,
        offerPriceUsd: attachedOfferUsd,
        createdAtMs: Date.now(),
      };

      appendMessageToRoom(roomId, item);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "chat:message", message: item }));
      }
      setDraftText("");
      void triggerSmartPartnerReply(clean, roomId, attachedOfferUsd);
    } finally {
      setSending(false);
    }
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    void translateAndSendMessage(draftText);
  };

  const handleVoiceMessageToggle = async () => {
    if (recordingMsgVoice) {
      msgRecorderRef.current?.stop();
      setRecordingMsgVoice(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCallNotice("Microphone unavailable in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      msgChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) msgChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(msgChunksRef.current, { type: rec.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onload = async () => {
          setSending(true);
          try {
            const res = await fetch("/api/ai/call-translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                audioBase64: reader.result as string,
                mimeType: blob.type || "audio/webm",
                targetLanguage: recipientLanguage,
              }),
            });
            const data = await res.json();
            if (res.ok && (data.originalText || data.translatedText)) {
              const item: DirectMessageItem = {
                id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                roomId,
                senderUid: userUid,
                senderName: userName,
                senderLanguage: data.detectedLanguage || targetLanguage,
                originalText: data.originalText || "Voice Message",
                translatedText: data.translatedText || data.originalText,
                targetLanguage: recipientLanguage,
                createdAtMs: Date.now(),
              };
              appendMessageToRoom(roomId, item);
              if (wsRef.current?.readyState === WebSocket.OPEN) {
                wsRef.current.send(JSON.stringify({ type: "chat:message", message: item }));
              }
              void triggerSmartPartnerReply(item.originalText, roomId);
            }
          } finally {
            setSending(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      msgRecorderRef.current = rec;
      rec.start();
      setRecordingMsgVoice(true);
    } catch {
      setCallNotice("Microphone permission denied.");
    }
  };

  const handleStartCall = async (isVideo: boolean) => {
    setCallNotice(null);
    setCallIsVideo(isVideo);
    setCallActive(true);
    let stream: MediaStream | null = null;
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: isVideo });
        localStreamRef.current = stream;
        if (localVideoRef.current && isVideo) {
          localVideoRef.current.srcObject = stream;
        }
      } catch {
        setCallNotice(
          "Camera/mic permission blocked in preview — Two-Way AI Translation HUD remains ready."
        );
      }
    }

    const pc = createPeerConnection(stream);
    try {
      const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: isVideo });
      await pc.setLocalDescription(offer);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: "call:offer",
            sdp: offer,
            isVideo,
          })
        );
      }
    } catch {
      // Keep HUD active for live AI subtitle session
    }
  };

  const handleEndCall = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "call:end" }));
    }
    cleanupMediaAndRtc();
  };

  const handleToggleCallMute = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = callMuted;
      });
    }
    setCallMuted((prev) => !prev);
  };

  const handleCallSpeechTranslate = async () => {
    if (capturingCallSpeech) {
      callRecorderRef.current?.stop();
      setCapturingCallSpeech(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCallNotice("Microphone unavailable for live speech translation.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      callChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) callChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(callChunksRef.current, { type: rec.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onload = async () => {
          setTranslatingCallSpeech(true);
          try {
            const res = await fetch("/api/ai/call-translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                audioBase64: reader.result as string,
                mimeType: blob.type || "audio/webm",
                targetLanguage: recipientLanguage,
              }),
            });
            const data = await res.json();
            if (res.ok && (data.originalText || data.translatedText)) {
              const line = {
                id: `sub_${Date.now()}`,
                speaker: userName,
                original: data.originalText || "",
                translated: data.translatedText || data.originalText || "",
              };
              setCallSubtitles((prev) => [...prev.slice(-14), line]);
              speakTranslated(line.translated);
              if (wsRef.current?.readyState === WebSocket.OPEN) {
                wsRef.current.send(
                  JSON.stringify({
                    type: "call:subtitle",
                    originalText: line.original,
                    translatedText: line.translated,
                  })
                );
              }
            }
          } finally {
            setTranslatingCallSpeech(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      callRecorderRef.current = rec;
      rec.start();
      setCapturingCallSpeech(true);
    } catch {
      setCallNotice("Microphone access denied.");
    }
  };

  const triggerEscrowFromComm = (label: "Hire Now" | "Safe Escrow Deal", priceUsd: number) => {
    onOpenEscrow({
      id: `comm_${Date.now()}`,
      title: `${label} via ${activeRoomLabel}`,
      counterparty: peers.find((p) => p.peerId !== peerIdRef.current)?.displayName || activeRoomLabel,
      unitPriceUsd: Math.max(1, priceUsd),
      ctaLabel: label,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-5xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <MessageSquare className="w-5 h-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold truncate">
                TAVIS Direct Inbox &amp; Two-Way AI Translated Calls
              </h2>
              <p className="text-xs text-slate-300 truncate">
                {wsStatus === "connected" ? "Live WebSocket Sync Active" : "AI Trade Sync Ready"} ·{" "}
                {Math.max(1, peers.length)} active in {activeRoomLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {inboxFolder === "requests" ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-bold">
                <Lock className="w-3.5 h-3.5" />
                <span>Calls Locked (Mutual Friends Only)</span>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const targetPeer =
                      peers.find((p) => p.peerId !== peerIdRef.current)?.displayName ||
                      activeDeskPartner.name;
                    if (onStartCall) {
                      onStartCall(false, targetPeer);
                    } else {
                      void handleStartCall(false);
                    }
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  aria-label="Audio Call"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Audio Call</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetPeer =
                      peers.find((p) => p.peerId !== peerIdRef.current)?.displayName ||
                      activeDeskPartner.name;
                    if (onStartCall) {
                      onStartCall(true, targetPeer);
                    } else {
                      void handleStartCall(true);
                    }
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  aria-label="Video Call"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Video Call</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              aria-label="Close Direct Inbox & Calls"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-hidden">
          {/* Sidebar: Rooms + Connected Peers + 2-Way Language */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50 p-4 space-y-4 overflow-y-auto">
            {/* Top Folder Toggle: Direct Desks vs Message Requests */}
            <div className="flex rounded-xl bg-slate-200 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setInboxFolder("direct")}
                className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                  inboxFolder === "direct"
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                Direct Desks
              </button>
              <button
                type="button"
                onClick={() => setInboxFolder("requests")}
                className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  inboxFolder === "requests"
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <Lock className="w-3 h-3 text-amber-600" />
                <span>Requests ({messageRequests.length})</span>
              </button>
            </div>

            {inboxFolder === "requests" ? (
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Pending Non-Friend Requests
                </span>
                {messageRequests.length === 0 ? (
                  <p className="text-xs text-slate-500 italic p-2">No pending requests</p>
                ) : (
                  messageRequests.map((req) => (
                    <button
                      key={req.id}
                      type="button"
                      onClick={() => setSelectedRequestId(req.id)}
                      className={`w-full p-3 rounded-2xl text-left border transition-all cursor-pointer ${
                        selectedRequestId === req.id
                          ? "bg-white border-slate-950 shadow-md"
                          : "bg-white/80 border-slate-200 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                        <span>{req.senderName}</span>
                        <span className="text-[10px] text-slate-400 font-normal">{req.createdAtLabel}</span>
                      </div>
                      <span className="text-[11px] text-blue-700 font-semibold block">{req.senderHandle}</span>
                      <p className="text-xs text-slate-600 line-clamp-1 mt-1">{req.lastMessage}</p>
                    </button>
                  ))
                )}
              </div>
            ) : (
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                  Trade &amp; Work Rooms
                </span>
                <div className="space-y-1.5">
                  {PRESET_ROOMS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRoomId(r.id)}
                      className={`w-full px-3 py-2 rounded-xl text-left text-xs font-semibold cursor-pointer ${
                        roomId === r.id
                          ? "bg-slate-950 text-white"
                          : "bg-white border border-slate-200 text-slate-800 hover:bg-slate-100"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-1.5">
              <input
                type="text"
                value={customRoomInput}
                onChange={(e) => setCustomRoomInput(e.target.value)}
                placeholder="Private room code..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (customRoomInput.trim()) {
                    setRoomId(customRoomInput.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "-"));
                    setCustomRoomInput("");
                  }
                }}
                className="px-3 py-2 rounded-xl bg-slate-950 text-white text-xs font-bold cursor-pointer"
              >
                Join
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-white border border-slate-200 space-y-2">
              <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                <span>Partner&apos;s Language (Two-Way AI)</span>
              </label>
              <select
                value={recipientLanguage}
                onChange={(e) => setRecipientLanguage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold"
              >
                {GLOBAL_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500">
                You speak <strong>{targetLanguage}</strong> &harr; Partner hears &amp; reads{" "}
                <strong>{recipientLanguage}</strong> live.
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-white border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Direct Desk &amp; Peers ({Math.max(1, peers.length)})</span>
                </span>
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto text-xs">
                {/* Verified Desk Partner Contact with 1-Tap Audio/Video Call */}
                <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">{activeDeskPartner.name}</p>
                    <p className="truncate text-[10px] text-emerald-700 font-semibold">
                      ● Online · {activeDeskPartner.language}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onStartCall ? onStartCall(false, activeDeskPartner.name) : void handleStartCall(false)
                      }
                      className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                      aria-label={`Audio call ${activeDeskPartner.name}`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onStartCall ? onStartCall(true, activeDeskPartner.name) : void handleStartCall(true)
                      }
                      className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
                      aria-label={`Video call ${activeDeskPartner.name}`}
                    >
                      <Video className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {peers
                  .filter((p) => p.peerId !== peerIdRef.current)
                  .map((p) => (
                    <div
                      key={p.peerId}
                      className="flex items-center justify-between text-slate-700 py-0.5 px-1"
                    >
                      <span className="truncate font-medium">{p.displayName}</span>
                      <span className="text-[11px] text-slate-500">{p.language}</span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Instant Deal Actions */}
            <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 space-y-2">
              <span className="text-[11px] font-bold text-blue-950 block">
                1-Tap In-Chat Escrow &amp; Hiring
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700">USD:</span>
                <input
                  type="number"
                  min={1}
                  value={offerUsd}
                  onChange={(e) => setOfferUsd(Number(e.target.value) || 1)}
                  className="w-24 px-2.5 py-1.5 rounded-xl border border-blue-200 bg-white text-xs font-mono-num"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => triggerEscrowFromComm("Hire Now", offerUsd)}
                  className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-slate-950 text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Hire Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerEscrowFromComm("Safe Escrow Deal", offerUsd)}
                  className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Safe Escrow</span>
                </button>
              </div>
            </div>
          </div>

          {/* Main Area: Active Call HUD + Live Chat Feed */}
          <div className="lg:col-span-8 flex flex-col min-h-0 bg-white">
            <audio ref={remoteAudioRef} autoPlay className="hidden" />

            {/* Active HD Audio/Video Call Panel */}
            {callActive && (
              <div className="p-4 bg-slate-950 text-white border-b border-slate-800 space-y-3 shrink-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-emerald-400 block">
                      HD {callIsVideo ? "Video" : "Audio"} Call Active · {activeRoomLabel}
                    </span>
                    {callNotice && <p className="text-[11px] text-amber-300 mt-0.5">{callNotice}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => triggerEscrowFromComm("Hire Now", offerUsd)}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Hire Now · {formatMoney(offerUsd, currencyCode)}
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerEscrowFromComm("Safe Escrow Deal", offerUsd)}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Safe Escrow Deal
                    </button>
                  </div>
                </div>

                {callIsVideo && (
                  <div className="grid grid-cols-2 gap-3">
                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      playsInline
                      className="w-full h-36 rounded-2xl bg-slate-900 object-cover border border-white/10"
                    />
                    <video
                      ref={localVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="w-full h-36 rounded-2xl bg-slate-900 object-cover border border-white/10"
                    />
                  </div>
                )}

                {/* Two-Way Live Voice Subtitles inside Call */}
                <div className="p-3 rounded-2xl bg-white/10 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-sky-300">
                      Two-Way Live Call Subtitles ({targetLanguage} &harr; {recipientLanguage})
                    </span>
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoSpeakTranslations}
                        onChange={(e) => setAutoSpeakTranslations(e.target.checked)}
                        className="accent-sky-400"
                      />
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Voice Readout</span>
                    </label>
                  </div>

                  {callSubtitles.length > 0 ? (
                    <div className="space-y-1 max-h-24 overflow-y-auto text-xs">
                      {callSubtitles.slice(-3).map((sub) => (
                        <div key={sub.id} className="bg-slate-950/70 rounded-xl px-3 py-1.5">
                          <span className="text-slate-400 text-[11px]">
                            {sub.speaker}: {sub.original}
                          </span>
                          <p className="text-amber-300 font-bold">{sub.translated}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-300">
                      Tap &ldquo;Speak Live Translation&rdquo; to translate speech live in {recipientLanguage}.
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleCallSpeechTranslate()}
                      disabled={translatingCallSpeech}
                      className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                        capturingCallSpeech
                          ? "bg-rose-600 text-white"
                          : "bg-sky-500 hover:bg-sky-400 text-slate-950"
                      }`}
                    >
                      {translatingCallSpeech ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : capturingCallSpeech ? (
                        <MicOff className="w-3.5 h-3.5" />
                      ) : (
                        <Mic className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {capturingCallSpeech
                          ? "Stop & Translate Now"
                          : "Speak Live Translation"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleCallMute}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold cursor-pointer"
                    >
                      {callMuted ? "Unmute Mic" : "Mute Mic"}
                    </button>

                    <button
                      type="button"
                      onClick={handleEndCall}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ml-auto"
                    >
                      <PhoneOff className="w-3.5 h-3.5" />
                      <span>End Call</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Chat Message Thread or Privacy-Locked Message Request */}
            {inboxFolder === "requests" ? (
              (() => {
                const activeReq = messageRequests.find((r) => r.id === selectedRequestId) || messageRequests[0];
                if (!activeReq) {
                  return (
                    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2">
                      <Lock className="w-8 h-8 text-slate-300" />
                      <p className="text-sm font-bold text-slate-800">No message requests pending</p>
                    </div>
                  );
                }
                return (
                  <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                    {/* Privacy Lock Banner */}
                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-300 text-slate-900 space-y-2">
                      <div className="flex items-center gap-2">
                        <Lock className="w-4 h-4 text-amber-700" />
                        <span className="text-xs font-bold text-amber-950 uppercase tracking-wide">
                          100% Privacy Lock Active · Non-Mutual Connection
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-snug">
                        Messages from users outside your mutual contacts are isolated here. Direct Inbox chat and Audio/Video calls are strictly locked until you accept this request.
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleAcceptRequest(activeReq.id)}
                          className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Accept Request &amp; Unlock Direct Calls</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeclineRequest(activeReq.id)}
                          className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <UserX className="w-3.5 h-3.5 text-rose-600" />
                          <span>Decline &amp; Block</span>
                        </button>
                      </div>
                    </div>

                    {/* Sender Identity & Message Preview */}
                    <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-sm">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-slate-950">{activeReq.senderName}</h3>
                          <span className="text-xs font-semibold text-blue-700">{activeReq.senderHandle}</span>
                        </div>
                        <span className="text-xs text-slate-400">{activeReq.createdAtLabel}</span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-800 space-y-1">
                        <span className="text-[10px] text-slate-400 font-bold block uppercase">
                          Message Content ({activeReq.senderLanguage})
                        </span>
                        <p className="font-medium text-slate-900">{activeReq.lastMessage}</p>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 min-h-[240px]">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-8 space-y-2">
                  <MessageSquare className="w-8 h-8 text-slate-300" />
                  <p className="text-sm font-bold text-slate-900">
                    Real-Time Bilingual Trade Channel Ready
                  </p>
                  <p className="text-xs text-slate-500 max-w-md">
                    Every message or voice note sent in {activeRoomLabel} is automatically translated
                    between {targetLanguage} and {recipientLanguage} via TAVIS AI &amp; WebSocket.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderUid === userUid;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                    >
                      <span className="text-[11px] text-slate-500 mb-1">
                        {msg.senderName} · {msg.senderLanguage} &rarr; {msg.targetLanguage}
                      </span>
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs space-y-1 ${
                          isMine
                            ? "bg-slate-950 text-white"
                            : "bg-slate-100 text-slate-950 border border-slate-200"
                        }`}
                      >
                        <p className="font-semibold">{msg.originalText}</p>
                        {msg.translatedText && msg.translatedText !== msg.originalText && (
                          <p
                            className={`pt-1 border-t ${
                              isMine
                                ? "border-white/15 text-amber-300"
                                : "border-slate-200 text-blue-800"
                            }`}
                          >
                            Translated: {msg.translatedText}
                          </p>
                        )}
                        {msg.offerPriceUsd && (
                          <div className="pt-2">
                            <button
                              type="button"
                              onClick={() =>
                                triggerEscrowFromComm("Safe Escrow Deal", msg.offerPriceUsd || offerUsd)
                              }
                              className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold cursor-pointer"
                            >
                              Lock Safe Escrow · {formatMoney(msg.offerPriceUsd, currencyCode)}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              {partnerTyping && (
                <div className="flex items-start">
                  <div className="px-3.5 py-2 rounded-2xl bg-slate-100 border border-slate-200 text-[11px] text-slate-600 font-semibold animate-pulse">
                    {activeDeskPartner.name.split(" (")[0]} is translating &amp; replying...
                  </div>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>
            )}

            {/* Compose Bar or Privacy Notice */}
            {inboxFolder === "requests" ? (
              <div className="p-3 sm:p-4 border-t border-slate-200 bg-slate-100 flex items-center justify-center text-xs text-slate-500 font-semibold gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-600" />
                <span>Accept request above to unlock direct messaging and WebRTC calls.</span>
              </div>
            ) : (
            <form
              onSubmit={handleSendText}
              className="p-3 sm:p-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center gap-2 shrink-0"
            >
              <button
                type="button"
                onClick={() => void handleVoiceMessageToggle()}
                disabled={sending}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  recordingMsgVoice
                    ? "bg-rose-600 text-white"
                    : "bg-white border border-slate-200 text-slate-800"
                }`}
              >
                {recordingMsgVoice ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4 text-blue-600" />
                )}
                <span>{recordingMsgVoice ? "Stop Voice" : "Speak"}</span>
              </button>

              <input
                type="text"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder={`Type in ${targetLanguage} (auto-translates to ${recipientLanguage})...`}
                className="flex-1 min-w-[180px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              />

              <button
                type="button"
                onClick={() =>
                  void translateAndSendMessage(
                    draftText.trim() || `Escrow offer proposal (${formatMoney(offerUsd, currencyCode)})`,
                    offerUsd
                  )
                }
                disabled={sending}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
              >
                Send Offer ({formatMoney(offerUsd, currencyCode)})
              </button>

              <button
                type="submit"
                disabled={sending || !draftText.trim()}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Send</span>
              </button>
            </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
