import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  GitBranch,
  Globe,
  Lock,
  LogOut,
  Play,
  User,
  X,
} from 'lucide-react';
import { SKIN_BY_ID } from '../game/constants';
import type { PlayerAccountProfile } from '../game/onlineTypes';
import {
  getTotalStars,
  getXpForNextLevel,
  isSkillNodeUnlocked,
} from '../game/storage';
import type { SaveData, SkillBranch, SkillNodeId, StoryChapterDef } from '../game/types';
import {
  getPlayerRank,
  SECRET_BOSS_DIALOGUE,
  SKILL_NODES,
  STORY_CHAPTERS,
} from '../game/v3data';
import type { AuthenticatedPlayer } from '../services/authSession';
import { SkinPortrait } from './GameIcons';
import { UI } from './uiTokens';

type ProfileTab = 'stats' | 'skills' | 'story';

interface ProfileModalProps {
  save: SaveData;
  account: PlayerAccountProfile | null;
  firebaseUser?: AuthenticatedPlayer | null;
  onPurchaseSkillNode: (nodeId: SkillNodeId) => void;
  onReplayStoryChapter: (chapter: StoryChapterDef) => void;
  onOpenAchievements: () => void;
  onOpenOnlineAccount: () => void;
  onSignOut?: () => Promise<void>;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  save,
  account,
  firebaseUser = null,
  onPurchaseSkillNode,
  onReplayStoryChapter,
  onOpenAchievements,
  onOpenOnlineAccount,
  onSignOut,
  onClose,
}) => {
  const hi = save.language === 'hi';
  const [activeTab, setActiveTab] = useState<ProfileTab>('stats');
  const [signingOut, setSigningOut] = useState(false);

  const skin = SKIN_BY_ID[save.selectedSkin];
  const rank = getPlayerRank(save.playerLevel);
  const xpNeeded = getXpForNextLevel(save.playerLevel);
  const xpPct = Math.min(100, Math.round((save.xp / xpNeeded) * 100));
  const totalStars = getTotalStars(save);
  const displayName =
    account?.username ||
    firebaseUser?.displayName ||
    firebaseUser?.email?.split('@')[0] ||
    (hi ? rank.hindiTitle : rank.title);

  const branches: Array<{ id: SkillBranch; title: string; titleHi: string }> = [
    { id: 'blade', title: 'Blade', titleHi: 'खड्ग' },
    { id: 'shadow', title: 'Shadow', titleHi: 'छाया' },
    { id: 'survival', title: 'Vitality', titleHi: 'संकल्प' },
  ];

  const tabs: Array<{ id: ProfileTab; label: string; labelHi: string; icon: React.ReactNode }> = [
    { id: 'stats', label: 'Overview', labelHi: 'प्रोफ़ाइल', icon: <User className="w-4 h-4" /> },
    { id: 'skills', label: 'Skills', labelHi: 'स्किल्स', icon: <GitBranch className="w-4 h-4" /> },
    { id: 'story', label: 'Story', labelHi: 'कहानी', icon: <BookOpen className="w-4 h-4" /> },
  ];

  const handleLogoutClick = async () => {
    if (!onSignOut || signingOut) return;
    setSigningOut(true);
    try {
      await onSignOut();
      onClose();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div
      className={UI.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label={hi ? 'प्रोफ़ाइल' : 'Profile'}
      data-testid="profile-modal"
    >
      <div className={`${UI.panel} max-w-3xl max-h-[92dvh]`}>
        {/* Header */}
        <div className={UI.panelHeader}>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#F8FAFC]">
            {hi ? 'प्रोफ़ाइल' : 'Profile'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={hi ? 'बंद करें' : 'Close profile'}
            className={UI.btnIcon}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 py-2.5 sm:py-3 border-b border-white/[0.06] bg-[#0F101A] flex items-center justify-between gap-2 overflow-x-auto">
          <div className={UI.tabTrack} role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                data-testid={`profile-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={activeTab === tab.id ? UI.tabActive : UI.tabIdle}
              >
                {tab.icon}
                <span>{hi ? tab.labelHi : tab.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAchievements();
              }}
              className={UI.btnSecondarySm}
            >
              <Award className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span>{hi ? 'पुरस्कार' : 'Awards'}</span>
            </button>
            <button
              type="button"
              data-testid="open-account-btn"
              onClick={() => {
                onClose();
                onOpenOnlineAccount();
              }}
              className={UI.btnSecondarySm}
            >
              <Globe className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{hi ? 'क्लाउड' : 'Cloud'}</span>
            </button>
            {onSignOut && firebaseUser && (
              <button
                type="button"
                disabled={signingOut}
                data-testid="profile-signout-btn"
                onClick={() => void handleLogoutClick()}
                className={`${UI.btnSecondarySm} text-rose-300 hover:text-rose-200 border-rose-500/25`}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{signingOut ? (hi ? 'लॉगआउट...' : 'Signing out...') : hi ? 'लॉगआउट' : 'Log Out'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {activeTab === 'stats' && (
            <div className="flex flex-col gap-4 sm:gap-5">
              {/* Hero Summary Row */}
              <div className={`${UI.card} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-[#10111C] flex items-center justify-center shrink-0">
                    <SkinPortrait skin={skin} size={52} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-base sm:text-lg font-bold text-[#F8FAFC] truncate">
                      {displayName}
                    </div>
                    {firebaseUser?.email && (
                      <div className="text-[11px] text-[#38BDF8] truncate mt-0.5">
                        {firebaseUser.email}
                      </div>
                    )}
                    <div className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
                      Lv.{save.playerLevel} · {totalStars} ★ · {save.xp}/{xpNeeded} XP
                    </div>
                  </div>
                </div>

                <div className="w-full sm:w-52 shrink-0">
                  <div className="h-2 rounded-full bg-[#0E0F18] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#7C3AED] transition-all"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Essential Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: hi ? 'लेवल पूर्ण' : 'Levels', value: Object.keys(save.completedLevels).length },
                  { label: hi ? 'बॉस पराजित' : 'Bosses', value: save.bossesDefeated.length },
                  { label: hi ? 'शत्रु पराजित' : 'Defeated', value: save.stats.enemiesDefeated },
                  { label: hi ? 'सर्वोच्च कॉम्बो' : 'Max Combo', value: `${save.stats.maxCombo}×` },
                ].map((stat) => (
                  <div key={stat.label} className={`${UI.card} p-4 text-center`}>
                    <div className="text-xs text-[#94A3B8]">{stat.label}</div>
                    <div className="font-display text-2xl font-bold text-[#F8FAFC] tabular-nums mt-1">
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'skills' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {branches.map((branch) => {
                const nodes = SKILL_NODES.filter((n) => n.branch === branch.id).sort(
                  (a, b) => a.tier - b.tier,
                );
                return (
                  <div key={branch.id} className="flex flex-col gap-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8] px-1">
                      {hi ? branch.titleHi : branch.title}
                    </div>
                    {nodes.map((node) => {
                      const current = save.skillTree[node.id] ?? 0;
                      const unlocked = isSkillNodeUnlocked(save, node.id);
                      const maxed = current >= node.maxLevel;
                      const coinCost = node.costCoins + current * 30;
                      const gemCost = node.costGems + current;
                      const canBuy =
                        unlocked && !maxed && save.totalCoins >= coinCost && save.totalGems >= gemCost;

                      return (
                        <div
                          key={node.id}
                          data-testid={`skill-node-${node.id}`}
                          className={`${maxed ? UI.cardActive : UI.card} p-3.5 flex flex-col gap-2.5`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#F8FAFC]">
                              {hi ? node.hindiName : node.name}
                            </span>
                            <span className="text-xs font-semibold text-[#38BDF8] tabular-nums">
                              {current}/{node.maxLevel}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => onPurchaseSkillNode(node.id)}
                            className={`w-full ${
                              maxed
                                ? UI.btnSecondarySm
                                : canBuy
                                  ? UI.btnPrimarySm
                                  : UI.btnDisabledSm
                            }`}
                          >
                            {maxed ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#38BDF8]" />
                                <span>MAX</span>
                              </>
                            ) : !unlocked ? (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>{hi ? 'लॉक' : 'Locked'}</span>
                              </>
                            ) : (
                              <span>
                                {coinCost}c · {gemCost}g
                              </span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'story' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[...STORY_CHAPTERS, SECRET_BOSS_DIALOGUE].map((ch) => {
                const reached =
                  ch.chapterNumber === 6
                    ? save.secretBossDefeated || save.storyChaptersSeen.includes(6)
                    : save.unlockedLevel >= ch.triggerLevel ||
                      save.storyChaptersSeen.includes(ch.chapterNumber);
                return (
                  <div
                    key={ch.chapterNumber}
                    className={`${UI.card} p-4 flex items-center justify-between gap-3`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F8FAFC] truncate">
                        {hi ? ch.hindiTitle : ch.title}
                      </div>
                      <div className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
                        {hi ? `लेवल ${ch.triggerLevel}` : `Level ${ch.triggerLevel}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!reached}
                      onClick={() => onReplayStoryChapter(ch)}
                      className={reached ? UI.btnSecondarySm : UI.btnDisabledSm}
                    >
                      {reached ? <Play className="w-3.5 h-3.5 text-[#38BDF8]" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>{reached ? (hi ? 'देखें' : 'Play') : hi ? 'लॉक' : 'Locked'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
