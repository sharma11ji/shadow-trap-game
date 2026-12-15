import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  Crown,
  Flame,
  Globe,
  Lock,
  LogIn,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Shield,
  Swords,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { SKINS, TOTAL_LEVELS } from '../game/constants';
import { fingerprintSave } from '../game/cloudSync';
import { PVP_ARENAS, RAID_BOSS_CATALOG } from '../game/customLevels';
import {
  EMOTE_LIST,
  QUICK_CHAT_PRESETS,
  type ChatMessage,
  type FriendRecord,
  type FriendRequestRecord,
  type GlobalEventDef,
  type LeaderboardCategory,
  type LeaderboardEntry,
  type MultiplayerMode,
  type MultiplayerRoomState,
  type MultiplayerRoomSummary,
  type PlayerAccountProfile,
  type PvpArenaId,
  type RoomInviteRecord,
} from '../game/onlineTypes';
import type { Language, SaveData, SkinId, WeaponId } from '../game/types';
import { WEAPONS } from '../game/v3data';
import { onlineClient, type WsConnectionStatus } from '../services/onlineClient';

export type OnlineHubTab = 'rooms' | 'friends' | 'leaderboards' | 'events' | 'account';

export interface CloudConflictPayload {
  cloudSave: SaveData;
  deviceLabel: string;
  clientUpdatedAt: string;
}

interface OnlineHubModalProps {
  initialTab?: OnlineHubTab;
  language: Language;
  save: SaveData;
  isOnline: boolean;
  wsStatus: WsConnectionStatus;
  onlineCount: number;
  account: PlayerAccountProfile | null;
  firebaseEmail: string | null;
  room: MultiplayerRoomState | null;
  chatMessages: ChatMessage[];
  incomingInvites: RoomInviteRecord[];
  mutedUids: string[];
  blockedUids: string[];
  cloudConflict: CloudConflictPayload | null;
  cloudSyncBusy: boolean;
  cloudSyncMessage: string | null;
  roomError: string | null;
  onClearRoomError: () => void;
  onSignInGoogle: () => Promise<void>;
  onSignInGuest: (username: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateUsername: (username: string) => Promise<void>;
  onManualCloudUpload: () => Promise<void>;
  onManualCloudCheck: () => Promise<void>;
  onResolveCloudConflict: (choice: 'merge' | 'keep_local' | 'use_cloud') => Promise<void>;
  onSelectSkin: (skinId: SkinId) => void;
  onSelectWeapon: (weaponId: WeaponId) => void;
  onToggleMute: (uid: string) => void;
  onToggleBlock: (uid: string) => void;
  onDismissInvite: (inviteId: string) => void;
  onClaimEventReward: (coins: number, gems: number) => void;
  onClose: () => void;
}

function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${s % 60}s`;
}

function modeLabel(mode: MultiplayerMode, hi: boolean): string {
  switch (mode) {
    case 'pvp_1v1':
      return hi ? 'PvP 1v1 द्वंद्व' : 'PvP 1v1 Arena';
    case 'pvp_2v2':
      return hi ? 'PvP 2v2 टीम युद्ध' : 'PvP 2v2 Arena';
    case 'boss_raid':
      return hi ? 'मल्टीप्लेयर बॉस रेड' : 'Boss Raid Co-op';
    case 'custom_coop':
      return hi ? 'कस्टम को-ऑप' : 'Custom Level Co-op';
    case 'open_world_coop':
      return hi ? 'ओपन वर्ल्ड को-ऑप' : 'Open World Co-op';
    case 'dungeon_coop':
      return hi ? 'तहखाना को-ऑप' : 'Dungeon Co-op';
    default:
      return hi ? 'को-ऑप अभियान' : 'Co-op Campaign';
  }
}

export const OnlineHubModal: React.FC<OnlineHubModalProps> = ({
  initialTab = 'rooms',
  language,
  save,
  isOnline,
  wsStatus,
  onlineCount,
  account,
  firebaseEmail,
  room,
  chatMessages,
  incomingInvites,
  mutedUids,
  blockedUids,
  cloudConflict,
  cloudSyncBusy,
  cloudSyncMessage,
  roomError,
  onClearRoomError,
  onSignInGoogle,
  onSignInGuest,
  onSignOut,
  onUpdateUsername,
  onManualCloudUpload,
  onManualCloudCheck,
  onResolveCloudConflict,
  onSelectSkin,
  onSelectWeapon,
  onToggleMute,
  onToggleBlock,
  onDismissInvite,
  onClaimEventReward,
  onClose,
}) => {
  const hi = language === 'hi';
  const [tab, setTab] = useState<OnlineHubTab>(initialTab);

  // Room creation / joining state
  const [roomMode, setRoomMode] = useState<MultiplayerMode>('pvp_1v1');
  const [roomName, setRoomName] = useState('Shadow Duel');
  const [isPrivate, setIsPrivate] = useState(true);
  const [maxPlayers, setMaxPlayers] = useState(2);
  const [pvpArenaId, setPvpArenaId] = useState<PvpArenaId>('moonlit_ruin');
  const [bossWorldIndex, setBossWorldIndex] = useState(0);
  const [coopLevelNumber, setCoopLevelNumber] = useState(1);
  const [joinCode, setJoinCode] = useState('');
  const [publicRooms, setPublicRooms] = useState<MultiplayerRoomSummary[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Room chat state
  const [chatText, setChatText] = useState('');
  const [chatNotice, setChatNotice] = useState<string | null>(null);

  // Friends state
  const [friends, setFriends] = useState<FriendRecord[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestRecord[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequestRecord[]>([]);
  const [serverInvites, setServerInvites] = useState<RoomInviteRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FriendRecord[]>([]);
  const [directFriendCode, setDirectFriendCode] = useState('');
  const [friendNotice, setFriendNotice] = useState<string | null>(null);

  // Leaderboards state
  const [lbCategory, setLbCategory] = useState<LeaderboardCategory>('top_players');
  const [lbPeriod, setLbPeriod] = useState('all');
  const [lbEntries, setLbEntries] = useState<LeaderboardEntry[]>([]);
  const [lbLoading, setLbLoading] = useState(false);

  // Global Events state
  const [events, setEvents] = useState<GlobalEventDef[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventNotice, setEventNotice] = useState<string | null>(null);

  // Account & Auth state
  const [guestNameInput, setGuestNameInput] = useState(
    () => localStorage.getItem('shadow_trap_guest_name') || 'ShadowRunner',
  );
  const [renameInput, setRenameInput] = useState(account?.username || '');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (account?.username) setRenameInput(account.username);
  }, [account?.username]);

  useEffect(() => {
    if (roomMode === 'pvp_1v1') setMaxPlayers(2);
    else if (roomMode === 'pvp_2v2') setMaxPlayers(4);
    else if (maxPlayers < 2) setMaxPlayers(4);
  }, [roomMode, maxPlayers]);

  const loadPublicRooms = useCallback(async () => {
    if (!isOnline) return;
    setRoomsLoading(true);
    try {
      const list = await onlineClient.fetchPublicRooms();
      setPublicRooms(list);
    } catch {
      // ignore transient error
    } finally {
      setRoomsLoading(false);
    }
  }, [isOnline]);

  const loadFriends = useCallback(async () => {
    if (!isOnline || !account) return;
    try {
      const res = await onlineClient.fetchFriends();
      setFriends(res.friends);
      setIncomingRequests(res.incomingRequests);
      setOutgoingRequests(res.outgoingRequests);
      setServerInvites(res.invites);
    } catch {
      // ignore
    }
  }, [isOnline, account]);

  const loadLeaderboard = useCallback(async () => {
    if (!isOnline) return;
    setLbLoading(true);
    try {
      const res = await onlineClient.fetchLeaderboard(lbCategory);
      setLbPeriod(res.periodKey);
      setLbEntries(res.entries);
    } catch {
      setLbEntries([]);
    } finally {
      setLbLoading(false);
    }
  }, [isOnline, lbCategory]);

  const loadEvents = useCallback(async () => {
    if (!isOnline) return;
    setEventsLoading(true);
    try {
      const res = await onlineClient.fetchGlobalEvents();
      setEvents(res.events);
    } catch {
      setEvents([]);
    } finally {
      setEventsLoading(false);
    }
  }, [isOnline]);

  useEffect(() => {
    if (tab === 'rooms') {
      void loadPublicRooms();
      if (account) void loadFriends();
    } else if (tab === 'friends') {
      void loadFriends();
    } else if (tab === 'leaderboards') {
      void loadLeaderboard();
    } else if (tab === 'events') {
      void loadEvents();
    }
  }, [tab, account, loadPublicRooms, loadFriends, loadLeaderboard, loadEvents]);

  // Live countdown tick for Global Events
  useEffect(() => {
    if (tab !== 'events' || events.length === 0) return;
    const id = window.setInterval(() => {
      setEvents((prev) => prev.map((e) => ({ ...e, remainingSec: Math.max(0, e.remainingSec - 1) })));
    }, 1000);
    return () => window.clearInterval(id);
  }, [tab, events.length]);

  const handleCreateRoom = () => {
    onClearRoomError();
    if (!account) {
      setTab('account');
      return;
    }
    onlineClient.createRoom({
      name: roomName.trim() || `${account.username}'s Room`,
      mode: roomMode,
      isPrivate,
      maxPlayers,
      levelNumber: coopLevelNumber,
      pvpArenaId,
      bossWorldIndex,
      skinId: save.selectedSkin,
      weaponId: save.equippedWeapon,
      weaponLevel: save.weaponLevels[save.equippedWeapon] ?? 1,
    });
  };

  const handleJoinRoom = (code: string) => {
    onClearRoomError();
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    if (!account) {
      setTab('account');
      return;
    }
    onlineClient.joinRoom(clean, {
      skinId: save.selectedSkin,
      weaponId: save.equippedWeapon,
      weaponLevel: save.weaponLevels[save.equippedWeapon] ?? 1,
    });
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleSendRoomChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!room || !chatText.trim()) return;
    const ok = onlineClient.sendChat(chatText.trim(), room.code, 'text');
    if (ok) {
      setChatText('');
      setChatNotice(null);
    } else {
      setChatNotice(hi ? 'कनेक्शन उपलब्ध नहीं है।' : 'Not connected to chat server.');
    }
  };

  const handleSearchPlayers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || !account) return;
    try {
      const results = await onlineClient.searchPlayers(searchQuery.trim());
      setSearchResults(results);
      if (results.length === 0) {
        setFriendNotice(hi ? 'कोई खिलाड़ी नहीं मिला।' : 'No matching players found.');
      } else {
        setFriendNotice(null);
      }
    } catch (err) {
      setFriendNotice(err instanceof Error ? err.message : 'Search failed.');
    }
  };

  const handleSendFriendRequest = async (payload: { targetUid?: string; targetCode?: string }) => {
    try {
      await onlineClient.sendFriendRequest(payload);
      setFriendNotice(hi ? 'फ्रेंड रिक्वेस्ट भेजी गई!' : 'Friend request sent!');
      setDirectFriendCode('');
      void loadFriends();
    } catch (err) {
      setFriendNotice(err instanceof Error ? err.message : 'Could not send request.');
    }
  };

  const handleRespondRequest = async (reqId: string, action: 'accept' | 'reject') => {
    try {
      await onlineClient.respondFriendRequest(reqId, action);
      setFriendNotice(
        action === 'accept'
          ? hi ? 'दोस्त जोड़ा गया!' : 'Friend added!'
          : hi ? 'अनुरोध अस्वीकार किया गया।' : 'Request declined.',
      );
      void loadFriends();
    } catch (err) {
      setFriendNotice(err instanceof Error ? err.message : 'Failed to respond.');
    }
  };

  const handleClaimEvent = async (ev: GlobalEventDef) => {
    try {
      const reward = await onlineClient.claimGlobalEventReward(ev.id);
      onClaimEventReward(reward.rewardCoins, reward.rewardGems);
      setEventNotice(
        hi
          ? `इनाम प्राप्त: +${reward.rewardCoins} सिक्के, +${reward.rewardGems} रत्न!`
          : `Claimed +${reward.rewardCoins} Coins & +${reward.rewardGems} Gems!`,
      );
      void loadEvents();
    } catch (err) {
      setEventNotice(err instanceof Error ? err.message : 'Unable to claim reward yet.');
    }
  };

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await onSignInGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGuestLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      await onSignInGuest(guestNameInput.trim() || 'ShadowRunner');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Guest sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameInput.trim()) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await onUpdateUsername(renameInput.trim());
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Rename failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const myRoomPlayer = room?.players.find((p) => p.uid === account?.uid) ?? null;
  const isOwner = Boolean(room && account && room.ownerUid === account.uid);
  const visibleRoomChat = chatMessages.filter(
    (m) =>
      m.channel === (room?.code || 'lobby') &&
      !blockedUids.includes(m.senderUid) &&
      !mutedUids.includes(m.senderUid),
  );
  const combinedInvites = [
    ...incomingInvites,
    ...serverInvites.filter((si) => !incomingInvites.some((ii) => ii.roomCode === si.roomCode)),
  ];

  const localFp = fingerprintSave(save);
  const cloudFp = cloudConflict ? fingerprintSave(cloudConflict.cloudSave) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="SHADOW TRAP 5.0 Online Hub"
      data-testid="online-hub-modal"
    >
      <div className="w-full max-w-5xl max-h-[94vh] bg-[#0B161E] border border-[#243C4B] rounded-xl shadow-2xl flex flex-col overflow-hidden text-[#EEF3F6]">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 bg-[#091219] border-b border-[#1E3342] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-[#38BDF8]" />
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-wide text-white">
                {hi ? 'SHADOW TRAP 5.0 · ऑनलाइन हब' : 'SHADOW TRAP 5.0 · Online Hub'}
              </h2>
              <div className="flex items-center gap-2 text-[11px] text-[#9BB0BE]">
                {wsStatus === 'connected' ? (
                  <span className="inline-flex items-center gap-1 text-[#34D399] font-semibold">
                    <Wifi className="w-3 h-3" />
                    {hi ? 'ऑनलाइन' : 'Connected'}
                    {onlineCount > 0 ? ` · ${onlineCount} ${hi ? 'ऑनलाइन' : 'online'}` : ''}
                  </span>
                ) : wsStatus === 'connecting' || wsStatus === 'reconnecting' ? (
                  <span className="inline-flex items-center gap-1 text-[#FBBF24] font-semibold">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    {hi ? 'कनेक्ट हो रहा है…' : 'Connecting…'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#FB7185] font-semibold">
                    <WifiOff className="w-3 h-3" />
                    {isOnline ? (hi ? 'साइन-इन आवश्यक' : 'Not Signed In') : (hi ? 'ऑफ़लाइन मोड' : 'Offline')}
                  </span>
                )}
                {account && (
                  <>
                    <span>·</span>
                    <span className="text-[#E2E8F0] font-semibold">{account.username}</span>
                    <span className="text-[#FDE68A] font-mono">{account.playerCode}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Online Hub"
            className="p-1.5 rounded-lg bg-[#12222E] hover:bg-[#1B3142] border border-[#253F50] text-[#B9CBD6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-3 sm:px-5 pt-2.5 bg-[#0A141C] border-b border-[#1D3140] flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: 'rooms', icon: Swords, label: hi ? 'मल्टीप्लेयर व PvP' : 'Multiplayer & PvP' },
              {
                id: 'friends',
                icon: Users,
                label: hi ? 'दोस्त' : 'Friends',
                badge: incomingRequests.length + combinedInvites.length,
              },
              { id: 'leaderboards', icon: Trophy, label: hi ? 'लीडरबोर्ड' : 'Leaderboards' },
              { id: 'events', icon: Flame, label: hi ? 'ग्लोबल इवेंट्स' : 'Global Events' },
              {
                id: 'account',
                icon: Cloud,
                label: hi ? 'अकाउंट व क्लाउड सेव' : 'Account & Cloud Save',
                badge: cloudConflict ? 1 : 0,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`hub-tab-${item.id}`}
                onClick={() => setTab(item.id)}
                className={`relative px-3 py-2 rounded-t-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
                  active
                    ? 'bg-[#11222E] text-[#FDE68A] border-[#F4B942]'
                    : 'text-[#9BB0BE] hover:text-white border-transparent'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {'badge' in item && item.badge > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#EF4444] text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Offline Banner */}
        {!isOnline && (
          <div className="px-5 py-2.5 bg-[#3B1722] border-b border-[#7F1D1D] text-xs text-[#FECDD3] flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              {hi
                ? 'आप ऑफ़लाइन हैं। अभियान, सर्वाइवल, और स्थानीय कस्टम लेवल पूरी तरह खेलने योग्य हैं; ऑनलाइन मल्टीप्लेयर और लीडरबोर्ड के लिए इंटरनेट आवश्यक है।'
                : 'You are currently offline. Single-player campaign, Survival, and local custom levels work offline; multiplayer and leaderboards require an internet connection.'}
            </span>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Quick Account Gate when signed out on online-only tabs */}
          {!account && (tab === 'rooms' || tab === 'friends') && isOnline && (
            <div className="p-4 rounded-xl bg-[#10202C] border border-[#2B4B60] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm text-[#FDE68A]">
                  {hi ? 'ऑनलाइन सत्र शुरू करें' : 'Connect to Play Online'}
                </h3>
                <p className="text-xs text-[#A3B8C6] mt-0.5">
                  {hi
                    ? 'मल्टीप्लेयर रूम, PvP एरीना और फ्रेंड सिस्टम के लिए Google या Guest के रूप में जुड़ें।'
                    : 'Sign in with Google (for Cloud Save) or join instantly as a Guest to host rooms, play PvP, and add friends.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('account')}
                className="px-4 py-2 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] font-bold text-xs cursor-pointer whitespace-nowrap"
              >
                {hi ? 'अकाउंट / गेस्ट चुनें' : 'Sign In / Guest'}
              </button>
            </div>
          )}

          {/* TAB 1: MULTIPLAYER & PVP ROOMS */}
          {tab === 'rooms' && (
            <div className="space-y-4">
              {roomError && (
                <div className="px-3.5 py-2.5 rounded-lg bg-[#3B1722] border border-[#9F1239] text-xs text-[#FECDD3] flex items-center justify-between">
                  <span>{roomError}</span>
                  <button type="button" onClick={onClearRoomError} className="text-[#FDA4AF] hover:text-white cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {room ? (
                /* ACTIVE ROOM LOBBY */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-7 space-y-3">
                    <div className="p-4 rounded-xl bg-[#0F1E29] border border-[#254052] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#1D3547] text-[#7DD3FC]">
                              {modeLabel(room.mode, hi)}
                            </span>
                            {room.isPrivate && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-[#2E1F3F] text-[#E9D5FF]">
                                <Lock className="w-3 h-3" /> {hi ? 'प्राइवेट' : 'Private'}
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-white mt-1">{room.name}</h3>
                        </div>

                        <div className="flex items-center gap-2 bg-[#081219] border border-[#2C4D63] rounded-lg px-3 py-1.5">
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-[#8CA6B7]">
                              {hi ? 'रूम कोड' : 'Room Code'}
                            </div>
                            <div
                              data-testid="active-room-code"
                              className="text-base font-mono font-bold tracking-widest text-[#F4B942]"
                            >
                              {room.code}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(room.code)}
                            className="p-1.5 rounded bg-[#142937] hover:bg-[#1E3B4F] text-[#D6E3EB] cursor-pointer"
                            title="Copy Room Code"
                          >
                            {copiedCode ? <Check className="w-4 h-4 text-[#34D399]" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Players List */}
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[#9BB0BE]">
                          {hi ? 'खिलाड़ी' : 'Players'} ({room.players.length}/{room.maxPlayers})
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {room.players.map((p) => (
                            <div
                              key={p.uid}
                              data-testid={`lobby-player-${p.username}`}
                              className="p-2.5 rounded-lg bg-[#09141C] border border-[#1E3544] flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-sm font-bold text-white truncate">
                                  {p.uid === room.ownerUid && <Crown className="w-3.5 h-3.5 text-[#F4B942] shrink-0" />}
                                  <span className="truncate">{p.username}</span>
                                </div>
                                <div className="text-[11px] text-[#8CA6B7] flex items-center gap-1.5">
                                  <span className="font-mono">{p.playerCode}</span>
                                  {(room.mode === 'pvp_1v1' || room.mode === 'pvp_2v2') && (
                                    <span
                                      className={`px-1.5 rounded text-[10px] font-bold ${
                                        p.team === 1
                                          ? 'bg-[#1D4ED8]/40 text-[#93C5FD]'
                                          : 'bg-[#BE123C]/40 text-[#FDA4AF]'
                                      }`}
                                    >
                                      T{p.team}
                                    </span>
                                  )}
                                  <span>·</span>
                                  <span>{WEAPONS.find((w) => w.id === p.weaponId)?.name ?? p.weaponId}</span>
                                </div>
                              </div>
                              <div className="flex flex-col items-end gap-1 shrink-0">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    p.ready
                                      ? 'bg-[#065F46] text-[#A7F3D0]'
                                      : 'bg-[#1F2937] text-[#9CA3AF]'
                                  }`}
                                >
                                  {p.ready ? (hi ? 'तैयार' : 'READY') : (hi ? 'प्रतीक्षा' : 'WAITING')}
                                </span>
                                {p.reconnecting && (
                                  <span className="text-[10px] text-[#FBBF24]">Reconnecting…</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Loadout quick-switch */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-[#1C313F]">
                        <label className="text-xs text-[#9BB0BE] space-y-1">
                          <span>{hi ? 'हथियार चुनें' : 'Match Weapon'}</span>
                          <select
                            value={save.equippedWeapon}
                            onChange={(e) => {
                              const wid = e.target.value as WeaponId;
                              onSelectWeapon(wid);
                              onlineClient.setReady(Boolean(myRoomPlayer?.ready), {
                                skinId: save.selectedSkin,
                                weaponId: wid,
                              });
                            }}
                            className="w-full px-2.5 py-1.5 rounded bg-[#081219] border border-[#243D4F] text-white text-xs"
                          >
                            {save.ownedWeapons.map((wid) => {
                              const w = WEAPONS.find((item) => item.id === wid);
                              return (
                                <option key={wid} value={wid}>
                                  {w?.name ?? wid} (Lv.{save.weaponLevels[wid] ?? 1})
                                </option>
                              );
                            })}
                          </select>
                        </label>
                        <label className="text-xs text-[#9BB0BE] space-y-1">
                          <span>{hi ? 'योद्धा चुनें' : 'Hero Skin'}</span>
                          <select
                            value={save.selectedSkin}
                            onChange={(e) => {
                              const sid = e.target.value as SkinId;
                              onSelectSkin(sid);
                              onlineClient.setReady(Boolean(myRoomPlayer?.ready), {
                                skinId: sid,
                                weaponId: save.equippedWeapon,
                              });
                            }}
                            className="w-full px-2.5 py-1.5 rounded bg-[#081219] border border-[#243D4F] text-white text-xs"
                          >
                            {save.ownedSkins.map((sid) => {
                              const s = SKINS.find((item) => item.id === sid);
                              return (
                                <option key={sid} value={sid}>
                                  {s?.name ?? sid}
                                </option>
                              );
                            })}
                          </select>
                        </label>
                      </div>

                      {/* Lobby Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          data-testid="room-ready-btn"
                          onClick={() =>
                            onlineClient.setReady(!myRoomPlayer?.ready, {
                              skinId: save.selectedSkin,
                              weaponId: save.equippedWeapon,
                            })
                          }
                          className={`px-4 py-2 rounded-lg font-bold text-xs cursor-pointer transition-colors ${
                            myRoomPlayer?.ready
                              ? 'bg-[#065F46] hover:bg-[#047857] text-[#D1FAE5]'
                              : 'bg-[#1D4ED8] hover:bg-[#2563EB] text-white'
                          }`}
                        >
                          {myRoomPlayer?.ready
                            ? hi ? 'तैयार हैं ✓' : 'Ready ✓'
                            : hi ? 'तैयार हों' : 'Mark Ready'}
                        </button>

                        {isOwner && (
                          <button
                            type="button"
                            data-testid="room-start-btn"
                            onClick={() => onlineClient.startMatch()}
                            className="px-5 py-2 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] font-bold text-xs cursor-pointer"
                          >
                            {hi ? 'मैच शुरू करें' : 'Start Match'}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onlineClient.leaveRoom()}
                          className="ml-auto px-3.5 py-2 rounded-lg bg-[#3B1722] hover:bg-[#4C1D2B] border border-[#7F1D1D] text-[#FECDD3] font-semibold text-xs cursor-pointer"
                        >
                          {hi ? 'रूम छोड़ें' : 'Leave Room'}
                        </button>
                      </div>

                      {/* Online Friends Quick Invite */}
                      {friends.length > 0 && (
                        <div className="pt-2 border-t border-[#1C313F]">
                          <div className="text-[11px] font-semibold text-[#9BB0BE] mb-1.5">
                            {hi ? 'दोस्तों को आमंत्रित करें' : 'Invite Online Friends'}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {friends.map((f) => (
                              <button
                                key={f.uid}
                                type="button"
                                disabled={!f.online}
                                onClick={() => onlineClient.inviteFriendToRoom(f.uid)}
                                className="px-2.5 py-1 rounded bg-[#132633] hover:bg-[#1C3648] disabled:opacity-40 border border-[#264457] text-xs flex items-center gap-1.5 cursor-pointer"
                              >
                                <span
                                  className={`w-2 h-2 rounded-full ${f.online ? 'bg-[#34D399]' : 'bg-[#64748B]'}`}
                                />
                                <span>{f.username}</span>
                                <span className="text-[#F4B942] font-bold">+</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Room Chat Panel */}
                  <div className="lg:col-span-5 p-3.5 rounded-xl bg-[#0F1E29] border border-[#254052] flex flex-col h-[360px]">
                    <div className="flex items-center justify-between pb-2 border-b border-[#1E3342]">
                      <span className="text-xs font-bold text-[#7DD3FC] flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5" />
                        {hi ? 'रूम चैट' : 'Room Chat'}
                      </span>
                      <div className="flex items-center gap-1">
                        {EMOTE_LIST.map((em) => (
                          <button
                            key={em.id}
                            type="button"
                            onClick={() => onlineClient.sendEmote(em.id)}
                            title={em.label}
                            className="px-1.5 py-0.5 rounded bg-[#09141C] hover:bg-[#193040] text-xs cursor-pointer"
                          >
                            {em.symbol}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto py-2 space-y-1.5 text-xs">
                      {visibleRoomChat.length === 0 ? (
                        <div className="text-[#7892A3] text-center py-6">
                          {hi ? 'चैट शुरू करने के लिए संदेश भेजें।' : 'Say hello or share the 6-char room code with friends.'}
                        </div>
                      ) : (
                        visibleRoomChat.map((m) => (
                          <div key={m.id} className="leading-snug flex items-start justify-between gap-2">
                            <div>
                              {m.kind === 'system' ? (
                                <span className="text-[#93C5FD] italic">{m.text}</span>
                              ) : (
                                <>
                                  <span className="font-bold text-[#FDE68A]">{m.senderName}: </span>
                                  <span className="text-[#E2E8F0]">{m.text}</span>
                                </>
                              )}
                            </div>
                            {m.senderUid !== account?.uid && m.kind !== 'system' && (
                              <div className="flex items-center gap-1 shrink-0 text-[10px]">
                                <button
                                  type="button"
                                  onClick={() => onToggleMute(m.senderUid)}
                                  className="text-[#8CA6B7] hover:text-white cursor-pointer"
                                >
                                  Mute
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onToggleBlock(m.senderUid)}
                                  className="text-[#FB7185] hover:text-white cursor-pointer"
                                >
                                  Block
                                </button>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    {/* Quick Chat chips */}
                    <div className="flex flex-wrap gap-1 py-1.5 border-t border-[#1C313F]">
                      {QUICK_CHAT_PRESETS.slice(0, 4).map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => onlineClient.sendChat(hi ? q.textHi : q.text, room.code, 'quick')}
                          className="px-2 py-0.5 rounded bg-[#132633] hover:bg-[#1E3B4F] text-[10px] text-[#CBE0ED] cursor-pointer"
                        >
                          {hi ? q.textHi : q.text}
                        </button>
                      ))}
                    </div>

                    {chatNotice && <div className="text-[11px] text-[#FDA4AF] mb-1">{chatNotice}</div>}

                    <form onSubmit={handleSendRoomChat} className="flex items-center gap-1.5 pt-1">
                      <input
                        type="text"
                        data-testid="room-chat-input"
                        value={chatText}
                        onChange={(e) => setChatText(e.target.value)}
                        maxLength={180}
                        placeholder={hi ? 'संदेश लिखें…' : 'Type message…'}
                        className="flex-1 px-2.5 py-1.5 rounded bg-[#081219] border border-[#243D4F] text-xs text-white"
                      />
                      <button
                        type="submit"
                        data-testid="room-chat-send"
                        className="px-3 py-1.5 rounded bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#081219] font-bold text-xs cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                </div>
              ) : (
                /* CREATE OR JOIN ROOM */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Create Room Card */}
                  <div className="lg:col-span-7 p-4 rounded-xl bg-[#0F1E29] border border-[#243E50] space-y-3">
                    <h3 className="text-sm font-bold text-[#FDE68A] flex items-center gap-2">
                      <Plus className="w-4 h-4" />
                      {hi ? 'नया मल्टीप्लेयर रूम बनाएँ' : 'Create Multiplayer Room'}
                    </h3>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'open_world_coop', label: 'Open World Co-op' },
                          { id: 'dungeon_coop', label: 'Dungeon Co-op' },
                          { id: 'pvp_1v1', label: 'PvP 1v1' },
                          { id: 'pvp_2v2', label: 'PvP 2v2' },
                          { id: 'boss_raid', label: 'Boss Raid' },
                          { id: 'coop_campaign', label: 'Campaign Co-op' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          data-testid={`mode-select-${m.id}`}
                          onClick={() => setRoomMode(m.id)}
                          className={`px-2.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            roomMode === m.id
                              ? 'bg-[#F4B942] text-[#091117] border-[#F4B942]'
                              : 'bg-[#09141C] text-[#CBE0ED] border-[#223B4D] hover:bg-[#132633]'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className="text-xs text-[#9BB0BE] space-y-1">
                        <span>{hi ? 'रूम का नाम' : 'Room Name'}</span>
                        <input
                          type="text"
                          value={roomName}
                          onChange={(e) => setRoomName(e.target.value)}
                          maxLength={32}
                          className="w-full px-2.5 py-1.5 rounded bg-[#081219] border border-[#243D4F] text-white text-xs"
                        />
                      </label>

                      {(roomMode === 'pvp_1v1' || roomMode === 'pvp_2v2') && (
                        <label className="text-xs text-[#9BB0BE] space-y-1">
                          <span>{hi ? 'PvP एरीना मैप' : 'Arena Map'}</span>
                          <select
                            value={pvpArenaId}
                            onChange={(e) => setPvpArenaId(e.target.value as PvpArenaId)}
                            className="w-full px-2.5 py-1.5 rounded bg-[#081219] border border-[#243D4F] text-white text-xs"
                          >
                            {PVP_ARENAS.map((a) => (
                              <option key={a.id} value={a.id}>
                                {hi ? a.hindiName : a.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      {roomMode === 'boss_raid' && (
                        <label className="text-xs text-[#9BB0BE] space-y-1">
                          <span>{hi ? 'रेड बॉस चुनें' : 'Select Raid Boss'}</span>
                          <select
                            value={bossWorldIndex}
                            onChange={(e) => setBossWorldIndex(Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 rounded bg-[#081219] border border-[#243D4F] text-white text-xs"
                          >
                            {RAID_BOSS_CATALOG.map((b) => (
                              <option key={b.worldIndex} value={b.worldIndex}>
                                {b.name} ({b.baseHp} HP)
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      {roomMode === 'coop_campaign' && (
                        <label className="text-xs text-[#9BB0BE] space-y-1">
                          <span>{hi ? 'लेवल चुनें (1–50)' : 'Campaign Level (1–50)'}</span>
                          <input
                            type="number"
                            min={1}
                            max={TOTAL_LEVELS}
                            value={coopLevelNumber}
                            onChange={(e) =>
                              setCoopLevelNumber(Math.max(1, Math.min(TOTAL_LEVELS, Number(e.target.value) || 1)))
                            }
                            className="w-full px-2.5 py-1.5 rounded bg-[#081219] border border-[#243D4F] text-white text-xs"
                          />
                        </label>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs text-[#D6E3EB] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isPrivate}
                          onChange={(e) => setIsPrivate(e.target.checked)}
                          className="accent-[#F4B942]"
                        />
                        <span>{hi ? 'प्राइवेट रूम (केवल 6-अक्षर कोड)' : 'Private Room (6-Char Code)'}</span>
                      </label>

                      {roomMode !== 'pvp_1v1' && roomMode !== 'pvp_2v2' && (
                        <label className="inline-flex items-center gap-1.5 text-xs text-[#9BB0BE]">
                          <span>{hi ? 'अधिकतम खिलाड़ी:' : 'Max Players:'}</span>
                          <select
                            value={maxPlayers}
                            onChange={(e) => setMaxPlayers(Number(e.target.value))}
                            className="px-2 py-1 rounded bg-[#081219] border border-[#243D4F] text-white text-xs"
                          >
                            <option value={2}>2</option>
                            <option value={3}>3</option>
                            <option value={4}>4</option>
                          </select>
                        </label>
                      )}

                      <button
                        type="button"
                        data-testid="create-room-btn"
                        disabled={!isOnline}
                        onClick={handleCreateRoom}
                        className="ml-auto px-5 py-2 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] disabled:opacity-40 text-[#091117] font-bold text-xs cursor-pointer"
                      >
                        {hi ? 'रूम बनाएँ' : 'Create Room'}
                      </button>
                    </div>
                  </div>

                  {/* Join by Code & Public Rooms */}
                  <div className="lg:col-span-5 space-y-3">
                    <div className="p-4 rounded-xl bg-[#0F1E29] border border-[#243E50] space-y-2.5">
                      <h3 className="text-sm font-bold text-[#7DD3FC]">
                        {hi ? '6-अक्षर कोड से जुड़ें' : 'Join Private Room by Code'}
                      </h3>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          data-testid="join-room-code-input"
                          value={joinCode}
                          onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
                          placeholder="ABC123"
                          className="flex-1 px-3 py-2 rounded-lg bg-[#081219] border border-[#243D4F] text-white font-mono tracking-widest uppercase text-sm"
                        />
                        <button
                          type="button"
                          data-testid="join-room-btn"
                          disabled={!isOnline || joinCode.trim().length < 4}
                          onClick={() => handleJoinRoom(joinCode)}
                          className="px-4 py-2 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] disabled:opacity-40 text-[#081219] font-bold text-xs cursor-pointer"
                        >
                          {hi ? 'जुड़ें' : 'Join'}
                        </button>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[#0F1E29] border border-[#243E50] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-white">
                          {hi ? 'पब्लिक रूम' : 'Open Public Rooms'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => void loadPublicRooms()}
                          className="p-1.5 rounded bg-[#132633] hover:bg-[#1E3B4F] text-[#9BB0BE] cursor-pointer"
                          title="Refresh rooms"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${roomsLoading ? 'animate-spin' : ''}`} />
                        </button>
                      </div>

                      {publicRooms.length === 0 ? (
                        <div className="text-xs text-[#7E98A8] py-4 text-center">
                          {hi
                            ? 'अभी कोई पब्लिक रूम खुला नहीं है। ऊपर एक नया रूम बनाएँ!'
                            : 'No public rooms open right now. Create one to start a live session!'}
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                          {publicRooms.map((r) => (
                            <div
                              key={r.code}
                              className="p-2.5 rounded-lg bg-[#09141C] border border-[#1E3443] flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">{r.name}</div>
                                <div className="text-[11px] text-[#8CA6B7]">
                                  {modeLabel(r.mode, hi)} · {r.playerCount}/{r.maxPlayers} · {r.ownerName}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleJoinRoom(r.code)}
                                className="px-3 py-1 rounded bg-[#1D4ED8] hover:bg-[#2563EB] text-white font-bold text-xs cursor-pointer shrink-0"
                              >
                                {hi ? 'जुड़ें' : 'Join'}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: FRIENDS & INVITATIONS */}
          {tab === 'friends' && (
            <div className="space-y-4">
              {account && (
                <div className="p-3.5 rounded-xl bg-[#0F1E29] border border-[#243E50] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-[#8CA6B7]">
                      {hi ? 'आपकी यूनिक प्लेयर ID (दोस्तों को दें)' : 'Your Unique Player ID (Share to Add Friends)'}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span
                        data-testid="my-player-code"
                        className="text-base font-mono font-bold text-[#F4B942] tracking-wider"
                      >
                        {account.playerCode}
                      </span>
                      <span className="text-xs text-[#CBE0ED]">({account.username})</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(account.playerCode)}
                    className="px-3 py-1.5 rounded-lg bg-[#142937] hover:bg-[#1E3B4F] border border-[#2A495E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedCode ? (hi ? 'कॉपी हुआ' : 'Copied') : (hi ? 'ID कॉपी करें' : 'Copy ID')}
                  </button>
                </div>
              )}

              {friendNotice && (
                <div className="px-3.5 py-2 rounded-lg bg-[#122B3A] border border-[#2B5873] text-xs text-[#BAE6FD]">
                  {friendNotice}
                </div>
              )}

              {/* Incoming Room Invites */}
              {combinedInvites.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[#1A1A2E] border border-[#5B21B6] space-y-2">
                  <div className="text-xs font-bold text-[#E9D5FF]">
                    {hi ? 'रूम निमंत्रण' : 'Incoming Room Invitations'}
                  </div>
                  {combinedInvites.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-2.5 rounded-lg bg-[#0C1222] border border-[#3B2667] flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="text-xs">
                        <span className="font-bold text-white">{inv.fromUsername}</span>{' '}
                        <span className="text-[#C4B5FD]">
                          invited you to {inv.roomName} ({modeLabel(inv.mode, hi)}) · Code {inv.roomCode}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDismissInvite(inv.id);
                            handleJoinRoom(inv.roomCode);
                            setTab('rooms');
                          }}
                          className="px-3 py-1 rounded bg-[#F4B942] text-[#091117] font-bold text-xs cursor-pointer"
                        >
                          {hi ? 'जुड़ें' : 'Join Room'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDismissInvite(inv.id)}
                          className="px-2 py-1 rounded bg-[#1E293B] text-[#94A3B8] text-xs cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Search & Add Friends */}
                <div className="p-4 rounded-xl bg-[#0F1E29] border border-[#243E50] space-y-3">
                  <h3 className="text-sm font-bold text-[#7DD3FC] flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4" />
                    {hi ? 'खिलाड़ी खोजें या ID जोड़ें' : 'Find Players & Send Requests'}
                  </h3>

                  <form onSubmit={handleSearchPlayers} className="flex gap-2">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={hi ? 'यूज़रनेम या ST-XXXXXX…' : 'Username or ST-XXXXXX…'}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-[#081219] border border-[#243D4F] text-xs text-white"
                    />
                    <button
                      type="submit"
                      disabled={!account}
                      className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5" />
                      {hi ? 'खोजें' : 'Search'}
                    </button>
                  </form>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={directFriendCode}
                      onChange={(e) => setDirectFriendCode(e.target.value.toUpperCase())}
                      placeholder="Direct Player ID (ST-XXXXXX)"
                      className="flex-1 px-3 py-1.5 rounded-lg bg-[#081219] border border-[#243D4F] text-xs font-mono text-white"
                    />
                    <button
                      type="button"
                      disabled={!account || directFriendCode.trim().length < 5}
                      onClick={() => void handleSendFriendRequest({ targetCode: directFriendCode.trim() })}
                      className="px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#10B981] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                    >
                      {hi ? 'जोड़ें' : 'Add'}
                    </button>
                  </div>

                  {searchResults.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {searchResults.map((p) => (
                        <div
                          key={p.uid}
                          className="p-2 rounded-lg bg-[#09141C] border border-[#1E3443] flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="font-bold text-white">{p.username}</div>
                            <div className="text-[11px] text-[#8CA6B7] font-mono">
                              {p.playerCode} · ELO {p.pvpRating}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleSendFriendRequest({ targetUid: p.uid })}
                            className="px-2.5 py-1 rounded bg-[#059669] hover:bg-[#10B981] text-white font-bold text-[11px] cursor-pointer"
                          >
                            {hi ? 'रिक्वेस्ट भेजें' : 'Add Friend'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Incoming Requests */}
                  {incomingRequests.length > 0 && (
                    <div className="pt-2 border-t border-[#1D3241] space-y-1.5">
                      <div className="text-xs font-bold text-[#FDE68A]">
                        {hi ? 'आने वाले फ्रेंड रिक्वेस्ट' : 'Incoming Requests'} ({incomingRequests.length})
                      </div>
                      {incomingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="p-2 rounded-lg bg-[#09141C] border border-[#2D4759] flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-bold text-white">{req.fromUsername}</span>{' '}
                            <span className="text-[#8CA6B7] font-mono">{req.fromPlayerCode}</span>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleRespondRequest(req.id, 'accept')}
                              className="px-2.5 py-1 rounded bg-[#059669] hover:bg-[#10B981] text-white font-bold text-[11px] cursor-pointer"
                            >
                              {hi ? 'स्वीकार' : 'Accept'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRespondRequest(req.id, 'reject')}
                              className="px-2.5 py-1 rounded bg-[#3B1722] hover:bg-[#521D2E] text-[#FECDD3] font-bold text-[11px] cursor-pointer"
                            >
                              {hi ? 'अस्वीकार' : 'Reject'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {outgoingRequests.length > 0 && (
                    <div className="text-[11px] text-[#8CA6B7]">
                      Pending sent requests: {outgoingRequests.map((r) => r.toUsername).join(', ')}
                    </div>
                  )}
                </div>

                {/* Friend List */}
                <div className="p-4 rounded-xl bg-[#0F1E29] border border-[#243E50] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-[#34D399]" />
                      {hi ? 'फ्रेंड लिस्ट' : 'Friend List'} ({friends.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => void loadFriends()}
                      className="p-1.5 rounded bg-[#132633] hover:bg-[#1E3B4F] text-[#9BB0BE] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {friends.length === 0 ? (
                    <div className="text-xs text-[#7E98A8] py-6 text-center">
                      {hi
                        ? 'अभी कोई दोस्त नहीं जुड़े हैं। ऊपर प्लेयर ID से दोस्त जोड़ें।'
                        : 'No friends yet. Search by username or share your ST-XXXXXX code.'}
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {friends.map((f) => (
                        <div
                          key={f.uid}
                          className="p-2.5 rounded-lg bg-[#09141C] border border-[#1E3443] flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                f.online ? 'bg-[#34D399]' : 'bg-[#64748B]'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-white truncate">{f.username}</div>
                              <div className="text-[11px] text-[#8CA6B7]">
                                {f.online ? (hi ? 'ऑनलाइन' : 'Online') : (hi ? 'ऑफ़लाइन' : 'Offline')} · ELO {f.pvpRating}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {room && f.online && (
                              <button
                                type="button"
                                onClick={() => {
                                  onlineClient.inviteFriendToRoom(f.uid);
                                  setFriendNotice(`Invited ${f.username} to room ${room.code}!`);
                                }}
                                className="px-2.5 py-1 rounded bg-[#F4B942] text-[#091117] font-bold text-[11px] cursor-pointer"
                              >
                                {hi ? 'आमंत्रित करें' : 'Invite'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                await onlineClient.removeFriend(f.uid);
                                void loadFriends();
                              }}
                              className="px-2 py-1 rounded bg-[#1E293B] hover:bg-[#3B1722] text-[#94A3B8] hover:text-[#FECDD3] text-[11px] cursor-pointer"
                            >
                              {hi ? 'हटाएँ' : 'Remove'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: GLOBAL LEADERBOARDS */}
          {tab === 'leaderboards' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'top_players', label: hi ? 'टॉप खिलाड़ी' : 'Top Players' },
                      { id: 'fastest_level', label: hi ? 'सबसे तेज़ क्लियर' : 'Fastest Level' },
                      { id: 'highest_survival', label: hi ? 'सर्वोच्च सर्वाइवल' : 'Highest Survival' },
                      { id: 'best_pvp', label: hi ? 'सर्वश्रेष्ठ PvP' : 'Best PvP' },
                      { id: 'weekly', label: hi ? 'साप्ताहिक' : 'Weekly' },
                      { id: 'monthly', label: hi ? 'मासिक' : 'Monthly' },
                    ] as const
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      data-testid={`lb-tab-${c.id}`}
                      onClick={() => setLbCategory(c.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        lbCategory === c.id
                          ? 'bg-[#F4B942] text-[#091117] border-[#F4B942]'
                          : 'bg-[#0F1E29] text-[#CBE0ED] border-[#233C4D] hover:bg-[#172D3C]'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] font-mono text-[#8CA6B7]">
                  Period: {lbPeriod} · Server-Verified
                </span>
              </div>

              <div className="rounded-xl bg-[#0F1E29] border border-[#243E50] overflow-hidden">
                {lbLoading ? (
                  <div className="py-10 text-center text-xs text-[#9BB0BE]">
                    {hi ? 'रैंकिंग लोड हो रही है…' : 'Loading verified rankings…'}
                  </div>
                ) : lbEntries.length === 0 ? (
                  <div className="py-10 px-4 text-center space-y-1.5">
                    <Trophy className="w-7 h-7 text-[#F4B942]/60 mx-auto" />
                    <div className="text-sm font-bold text-white">
                      {hi ? 'अभी कोई सत्यापित रिकॉर्ड नहीं' : 'No Verified Records Yet'}
                    </div>
                    <p className="text-xs text-[#8CA6B7] max-w-md mx-auto">
                      {hi
                        ? 'इस श्रेणी में पहली रैंक दर्ज करने के लिए ऑनलाइन जुड़कर लेवल, सर्वाइवल या PvP मैच पूरा करें।'
                        : 'Rankings only list real server-verified matches and runs. Complete a level, survival run, or PvP battle while signed in to claim #1!'}
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#09141C] text-[#8CA6B7] border-b border-[#1E3342]">
                      <tr>
                        <th className="px-4 py-2.5 w-12">#</th>
                        <th className="px-4 py-2.5">{hi ? 'खिलाड़ी' : 'Player'}</th>
                        <th className="px-4 py-2.5">{hi ? 'स्कोर / समय' : 'Verified Result'}</th>
                        <th className="px-4 py-2.5 text-right">{hi ? 'सत्यापित' : 'Verified'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1A2D3B]">
                      {lbEntries.map((entry, idx) => (
                        <tr
                          key={entry.id}
                          className={entry.uid === account?.uid ? 'bg-[#173042]/60' : 'hover:bg-[#122431]'}
                        >
                          <td className="px-4 py-2.5 font-bold text-[#F4B942]">#{idx + 1}</td>
                          <td className="px-4 py-2.5">
                            <div className="font-bold text-white">{entry.username}</div>
                            <div className="text-[10px] font-mono text-[#7E98A8]">{entry.playerCode}</div>
                          </td>
                          <td className="px-4 py-2.5 font-bold text-[#6EE7B7]">{entry.displayValue}</td>
                          <td className="px-4 py-2.5 text-right text-[#8CA6B7]">
                            {new Date(entry.verifiedAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: GLOBAL EVENTS */}
          {tab === 'events' && (
            <div className="space-y-3">
              {eventNotice && (
                <div className="px-3.5 py-2 rounded-lg bg-[#064E3B] border border-[#059669] text-xs text-[#D1FAE5]">
                  {eventNotice}
                </div>
              )}

              {eventsLoading ? (
                <div className="py-10 text-center text-xs text-[#9BB0BE]">
                  {hi ? 'ग्लोबल इवेंट्स लोड हो रहे हैं…' : 'Syncing server-time Global Events…'}
                </div>
              ) : events.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#8CA6B7]">
                  {hi ? 'इवेंट डेटा लोड करने के लिए ऑनलाइन कनेक्ट हों।' : 'Connect online to view live server-scheduled Global Events.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {events.map((ev) => {
                    const pct = Math.min(100, Math.round((ev.myProgress / Math.max(1, ev.target)) * 100));
                    const commPct = ev.communityGoal
                      ? Math.min(100, Math.round((ev.communityTotal / ev.communityGoal) * 100))
                      : null;
                    const canClaim = Boolean(account && ev.myProgress >= ev.target && !ev.claimed);
                    return (
                      <div
                        key={ev.id}
                        className="p-4 rounded-xl bg-[#0F1E29] border border-[#243E50] flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#261B3E] text-[#E9D5FF]">
                              {ev.kind.replace('_', ' ')}
                            </span>
                            <span className="text-[11px] font-mono text-[#FDE68A]">
                              ⏱ {formatCountdown(ev.remainingSec)}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-white">{hi ? ev.hindiTitle : ev.title}</h3>
                          <p className="text-xs text-[#9BB0BE]">{hi ? ev.hindiDescription : ev.description}</p>
                        </div>

                        <div className="space-y-2">
                          <div>
                            <div className="flex justify-between text-[11px] mb-1">
                              <span className="text-[#CBE0ED]">
                                {hi ? 'आपकी प्रगति' : 'Your Progress'}: {ev.myProgress}/{ev.target} {ev.unitLabel}
                              </span>
                              <span className="text-[#6EE7B7] font-bold">{pct}%</span>
                            </div>
                            <div className="h-2 rounded-full bg-[#081219] overflow-hidden">
                              <div className="h-full bg-[#34D399]" style={{ width: `${pct}%` }} />
                            </div>
                          </div>

                          {commPct !== null && ev.communityGoal && (
                            <div>
                              <div className="flex justify-between text-[11px] mb-1 text-[#93C5FD]">
                                <span>Community Goal</span>
                                <span>
                                  {ev.communityTotal}/{ev.communityGoal} ({commPct}%)
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#081219] overflow-hidden">
                                <div className="h-full bg-[#38BDF8]" style={{ width: `${commPct}%` }} />
                              </div>
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-1">
                            <div className="text-xs font-bold text-[#FDE68A]">
                              +{ev.rewardCoins} Coins · +{ev.rewardGems} Gems
                            </div>
                            <button
                              type="button"
                              disabled={!canClaim}
                              onClick={() => void handleClaimEvent(ev)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                                ev.claimed
                                  ? 'bg-[#1E293B] text-[#64748B]'
                                  : canClaim
                                    ? 'bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117]'
                                    : 'bg-[#142735] text-[#6E8A9C] opacity-60'
                              }`}
                            >
                              {ev.claimed
                                ? hi ? 'प्राप्त ✓' : 'Claimed ✓'
                                : hi ? 'इनाम लें' : 'Claim Reward'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: ACCOUNT & CLOUD SAVE */}
          {tab === 'account' && (
            <div className="space-y-4">
              {authError && (
                <div className="px-3.5 py-2 rounded-lg bg-[#3B1722] border border-[#9F1239] text-xs text-[#FECDD3]">
                  {authError}
                </div>
              )}

              {!account ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Google Sign-In (Firebase Auth + Cloud Save) */}
                  <div className="p-5 rounded-xl bg-[#0F1E29] border border-[#2C4D63] space-y-3">
                    <div className="flex items-center gap-2 text-[#7DD3FC] font-bold text-sm">
                      <Cloud className="w-5 h-5" />
                      {hi ? 'Google अकाउंट व क्लाउड सेव' : 'Google Account & Cloud Save'}
                    </div>
                    <p className="text-xs text-[#9BB0BE] leading-relaxed">
                      {hi
                        ? 'Google से साइन इन करें ताकि आपकी प्रगति, हथियार, स्किन और उपलब्धियाँ सुरक्षित क्लाउड में सिंक रहें और दूसरे डिवाइस पर माइग्रेट हो सकें।'
                        : 'Sign in with Google via Firebase Authentication to unlock cross-device Cloud Save, conflict-safe sync, and persistent creator identity.'}
                    </p>
                    <button
                      type="button"
                      data-testid="google-signin-btn"
                      disabled={authBusy || !isOnline}
                      onClick={() => void handleGoogleLogin()}
                      className="w-full py-2.5 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] disabled:opacity-40 text-[#091117] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      {authBusy ? 'Signing in…' : hi ? 'Google से साइन इन करें' : 'Continue with Google'}
                    </button>
                  </div>

                  {/* Guest Mode */}
                  <form
                    onSubmit={handleGuestLogin}
                    className="p-5 rounded-xl bg-[#0F1E29] border border-[#243E50] space-y-3"
                  >
                    <div className="flex items-center gap-2 text-[#6EE7B7] font-bold text-sm">
                      <Shield className="w-5 h-5" />
                      {hi ? 'गेस्ट मोड (तुरंत ऑनलाइन खेलें)' : 'Guest Mode (Instant Online Play)'}
                    </div>
                    <p className="text-xs text-[#9BB0BE] leading-relaxed">
                      {hi
                        ? 'बिना ईमेल के तुरंत मल्टीप्लेयर, PvP एरीना, फ्रेंड सिस्टम और कम्युनिटी लेवल खेलें। आपकी प्रगति स्थानीय रूप से सेव रहेगी।'
                        : 'Jump straight into live multiplayer rooms, PvP arenas, chat, and community levels with a unique ST-XXXXXX player ID. Progress stays saved locally.'}
                    </p>
                    <input
                      type="text"
                      data-testid="guest-username-input"
                      value={guestNameInput}
                      onChange={(e) => setGuestNameInput(e.target.value)}
                      minLength={2}
                      maxLength={20}
                      placeholder="Choose display name…"
                      className="w-full px-3 py-2 rounded-lg bg-[#081219] border border-[#243D4F] text-white text-xs"
                    />
                    <button
                      type="submit"
                      data-testid="guest-connect-btn"
                      disabled={authBusy || !isOnline}
                      className="w-full py-2.5 rounded-lg bg-[#10B981] hover:bg-[#34D399] disabled:opacity-40 text-[#052E16] font-bold text-xs cursor-pointer"
                    >
                      {authBusy ? 'Connecting…' : hi ? 'गेस्ट के रूप में ऑनलाइन जुड़ें' : 'Connect as Guest'}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Profile Summary + Rename + Sign Out */}
                  <div className="p-4 rounded-xl bg-[#0F1E29] border border-[#243E50] flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-white">{account.username}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#142937] text-[#F4B942]">
                          {account.playerCode}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            account.emailVerified
                              ? 'bg-[#065F46] text-[#A7F3D0]'
                              : 'bg-[#1E293B] text-[#CBD5E1]'
                          }`}
                        >
                          {account.emailVerified ? 'Google Verified' : 'Guest Session'}
                        </span>
                      </div>
                      <div className="text-xs text-[#9BB0BE]">
                        {firebaseEmail ? `${firebaseEmail} · ` : ''}
                        PvP ELO: <strong className="text-[#FDE68A]">{account.pvpRating}</strong> ({account.pvpWins}W /{' '}
                        {account.pvpLosses}L)
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <form onSubmit={handleRenameSubmit} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={renameInput}
                          onChange={(e) => setRenameInput(e.target.value)}
                          maxLength={20}
                          className="px-2.5 py-1.5 rounded bg-[#081219] border border-[#243D4F] text-xs text-white w-36"
                        />
                        <button
                          type="submit"
                          disabled={authBusy}
                          className="px-3 py-1.5 rounded bg-[#1D4ED8] hover:bg-[#2563EB] text-white font-bold text-xs cursor-pointer"
                        >
                          {hi ? 'नाम बदलें' : 'Rename'}
                        </button>
                      </form>
                      <button
                        type="button"
                        onClick={() => void onSignOut()}
                        className="px-3 py-1.5 rounded bg-[#3B1722] hover:bg-[#4C1D2B] border border-[#7F1D1D] text-[#FECDD3] font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        {hi ? 'लॉग आउट' : 'Sign Out'}
                      </button>
                    </div>
                  </div>

                  {/* Cloud Save & Conflict Resolution */}
                  <div className="p-4 rounded-xl bg-[#0F1E29] border border-[#243E50] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#7DD3FC] flex items-center gap-1.5">
                          <Cloud className="w-4 h-4" />
                          {hi ? 'क्लाउड सेव और डिवाइस माइग्रेशन' : 'Cloud Save & Device Migration'}
                        </h3>
                        <p className="text-xs text-[#8CA6B7]">
                          {hi
                            ? 'लोकल सेव को कभी भी पुराने क्लाउड डेटा से ओवरराइट नहीं किया जाता।'
                            : 'Your newer local save is never silently overwritten by older cloud data.'}
                        </p>
                      </div>

                      {account.emailVerified ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={cloudSyncBusy}
                            onClick={() => void onManualCloudUpload()}
                            className="px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#10B981] disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <CloudUpload className="w-3.5 h-3.5" />
                            {hi ? 'क्लाउड में सेव करें' : 'Upload Save'}
                          </button>
                          <button
                            type="button"
                            disabled={cloudSyncBusy}
                            onClick={() => void onManualCloudCheck()}
                            className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <CloudDownload className="w-3.5 h-3.5" />
                            {hi ? 'क्लाउड सिंक जांचें' : 'Check Cloud'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={() => void handleGoogleLogin()}
                          className="px-3.5 py-1.5 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] font-bold text-xs cursor-pointer"
                        >
                          {hi ? 'क्लाउड सेव के लिए Google जोड़ें' : 'Upgrade to Google for Cloud Save'}
                        </button>
                      )}
                    </div>

                    {cloudSyncMessage && (
                      <div className="px-3 py-2 rounded bg-[#09141C] border border-[#244357] text-xs text-[#BAE6FD]">
                        {cloudSyncMessage}
                      </div>
                    )}

                    {/* Local summary */}
                    <div className="p-3 rounded-lg bg-[#09141C] border border-[#1E3443] text-xs grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div>
                        <div className="text-[#7E98A8]">Local Level</div>
                        <div className="font-bold text-white">Lv.{localFp.unlockedLevel} ({localFp.completedCount} cleared)</div>
                      </div>
                      <div>
                        <div className="text-[#7E98A8]">Player Rank</div>
                        <div className="font-bold text-[#93C5FD]">Lv.{localFp.playerLevel} · {localFp.xp} XP</div>
                      </div>
                      <div>
                        <div className="text-[#7E98A8]">Resources</div>
                        <div className="font-bold text-[#FDE68A]">{localFp.totalCoins} Coins · {localFp.totalGems} Gems</div>
                      </div>
                      <div>
                        <div className="text-[#7E98A8]">Last Local Save</div>
                        <div className="font-semibold text-[#CBE0ED]">
                          {save.lastSavedAt ? new Date(save.lastSavedAt).toLocaleString() : 'Now'}
                        </div>
                      </div>
                    </div>

                    {/* Explicit Cloud Save Conflict Resolution UI */}
                    {cloudConflict && cloudFp && (
                      <div className="p-4 rounded-xl bg-[#271B0E] border border-[#D97706] space-y-3">
                        <div className="text-sm font-bold text-[#FDE68A]">
                          {hi ? 'क्लाउड सेव कॉन्फ़्लिक्ट मिला — चुनें कि क्या रखना है' : 'Cloud Save Conflict Detected — Choose How to Sync'}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-lg bg-[#0F1820] border border-[#284052]">
                            <div className="font-bold text-[#6EE7B7] mb-1">This Device (Local)</div>
                            <div>Unlocked: Level {localFp.unlockedLevel} ({localFp.completedCount} cleared)</div>
                            <div>Coins: {localFp.totalCoins} · Gems: {localFp.totalGems}</div>
                            <div>Weapons: {localFp.ownedWeapons} · Bosses: {localFp.bossesDefeated}/5</div>
                            <div className="text-[#8CA6B7] mt-1">
                              Saved: {save.lastSavedAt ? new Date(save.lastSavedAt).toLocaleString() : 'Just now'}
                            </div>
                          </div>
                          <div className="p-3 rounded-lg bg-[#0F1820] border border-[#284052]">
                            <div className="font-bold text-[#7DD3FC] mb-1">
                              Cloud Backup ({cloudConflict.deviceLabel})
                            </div>
                            <div>Unlocked: Level {cloudFp.unlockedLevel} ({cloudFp.completedCount} cleared)</div>
                            <div>Coins: {cloudFp.totalCoins} · Gems: {cloudFp.totalGems}</div>
                            <div>Weapons: {cloudFp.ownedWeapons} · Bosses: {cloudFp.bossesDefeated}/5</div>
                            <div className="text-[#8CA6B7] mt-1">
                              Saved: {new Date(cloudConflict.clientUpdatedAt).toLocaleString()}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={cloudSyncBusy}
                            onClick={() => void onResolveCloudConflict('merge')}
                            className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#34D399] text-[#052E16] font-bold text-xs cursor-pointer"
                          >
                            {hi ? 'स्मार्ट मर्ज (अनुशंसित)' : 'Smart Merge (Keep Best of Both)'}
                          </button>
                          <button
                            type="button"
                            disabled={cloudSyncBusy}
                            onClick={() => void onResolveCloudConflict('keep_local')}
                            className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white font-bold text-xs cursor-pointer"
                          >
                            {hi ? 'लोकल सेव रखें' : 'Keep Local Save'}
                          </button>
                          <button
                            type="button"
                            disabled={cloudSyncBusy}
                            onClick={() => void onResolveCloudConflict('use_cloud')}
                            className="px-3.5 py-2 rounded-lg bg-[#334155] hover:bg-[#475569] text-white font-bold text-xs cursor-pointer"
                          >
                            {hi ? 'क्लाउड सेव लोड करें' : 'Use Cloud Backup'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
