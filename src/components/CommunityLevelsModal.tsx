import React, { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  Flag,
  Heart,
  Play,
  PlusCircle,
  Search,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { compileCustomLevelToLevelDef } from '../game/customLevels';
import type { CommunityLevelRecord, PlayerAccountProfile } from '../game/onlineTypes';
import type { Language, LevelDef } from '../game/types';
import {
  submitContentReportToFirestore,
  toggleCommunityLevelLikeInFirestore,
  toggleFavoriteLevelInFirestore,
} from '../services/cloudService';
import { onlineClient } from '../services/onlineClient';

interface CommunityLevelsModalProps {
  language: Language;
  isOnline: boolean;
  account: PlayerAccountProfile | null;
  onPlayLevel: (levelDef: LevelDef, record: CommunityLevelRecord) => void;
  onHostCoopLevel: (record: CommunityLevelRecord) => void;
  onOpenEditor: () => void;
  onClose: () => void;
}

export const CommunityLevelsModal: React.FC<CommunityLevelsModalProps> = ({
  language,
  isOnline,
  account,
  onPlayLevel,
  onHostCoopLevel,
  onOpenEditor,
  onClose,
}) => {
  const hi = language === 'hi';
  const [levels, setLevels] = useState<CommunityLevelRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [queryText, setQueryText] = useState('');
  const [difficulty, setDifficulty] = useState('all');
  const [sort, setSort] = useState('popular');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [reportingLevel, setReportingLevel] = useState<CommunityLevelRecord | null>(null);
  const [reportReason, setReportReason] = useState<'inappropriate' | 'impossible' | 'spam'>('inappropriate');
  const [reportDetails, setReportDetails] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const loadLevels = useCallback(async () => {
    if (!isOnline) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const list = await onlineClient.fetchCommunityLevels({
        q: queryText.trim(),
        difficulty,
        sort,
      });
      setLevels(list);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not load community levels.');
    } finally {
      setLoading(false);
    }
  }, [isOnline, queryText, difficulty, sort]);

  useEffect(() => {
    void loadLevels();
  }, [loadLevels]);

  const handlePlay = async (rec: CommunityLevelRecord) => {
    try {
      await onlineClient.recordCommunityLevelPlay(rec.id);
    } catch {
      // non-blocking
    }
    const compiled = compileCustomLevelToLevelDef({
      id: rec.id,
      title: rec.title,
      editorData: rec.editorData,
    });
    onPlayLevel(compiled, rec);
  };

  const handleLike = async (rec: CommunityLevelRecord) => {
    if (!account) {
      setNotice('Sign in or start an online session to like levels.');
      return;
    }
    try {
      const res = await onlineClient.toggleCommunityLevelLike(rec.id);
      setLevels((prev) =>
        prev.map((l) => (l.id === rec.id ? { ...l, likedByMe: res.liked, likesCount: res.likesCount } : l)),
      );
      if (!account.isGuest && account.emailVerified) {
        void toggleCommunityLevelLikeInFirestore(rec.id, Boolean(rec.likedByMe), rec.likesCount).catch(() => {});
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to like level.');
    }
  };

  const handleFavorite = async (rec: CommunityLevelRecord) => {
    if (!account) {
      setNotice('Sign in or start an online session to favorite levels.');
      return;
    }
    try {
      const res = await onlineClient.toggleCommunityLevelFavorite(rec.id);
      setLevels((prev) =>
        prev.map((l) => (l.id === rec.id ? { ...l, favoritedByMe: res.favorited } : l)),
      );
      if (!account.isGuest && account.emailVerified) {
        void toggleFavoriteLevelInFirestore(rec.id, rec.title, Boolean(rec.favoritedByMe)).catch(() => {});
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to favorite level.');
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingLevel || !account) return;
    try {
      await onlineClient.submitModerationReport({
        targetType: 'level',
        targetId: reportingLevel.id,
        reason: reportReason,
        details: reportDetails,
      });
      if (!account.isGuest && account.emailVerified) {
        void submitContentReportToFirestore('level', reportingLevel.id, reportReason, reportDetails).catch(() => {});
      }
      setNotice(`Report submitted for "${reportingLevel.title}". Thank you for keeping the community safe.`);
      setReportingLevel(null);
      setReportDetails('');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Report failed.');
    }
  };

  const shown = favoritesOnly ? levels.filter((l) => l.favoritedByMe) : levels;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050B10]/90 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Community Levels Browser"
    >
      <div className="w-full max-w-5xl max-h-[90vh] bg-[#0B161F] border border-[#294354] rounded-xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#1E3342] flex flex-wrap items-center justify-between gap-2 bg-[#081118]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F4B942]">
              {hi ? 'कम्युनिटी लेवल ब्राउज़र' : 'Community Levels'}
            </h2>
            <p className="text-xs text-[#90A7B7]">
              {hi
                ? 'सत्यापित खिलाड़ी-निर्मित स्तर खेलें, पसंद करें या को-ऑप में होस्ट करें।'
                : 'Browse, play, like, favorite, and host validated player-created stages.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenEditor}
              className="px-3.5 py-2 rounded-lg bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#071318] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{hi ? 'नया लेवल बनाएँ' : 'Open Level Creator'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Community Levels"
              className="p-2 rounded-lg bg-[#132430] hover:bg-[#213B4D] text-[#9FB4C2] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="px-5 py-3 border-b border-[#1E3342] bg-[#0A141D] flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#7D95A5] absolute left-2.5 top-2.5" />
            <input
              type="text"
              aria-label="Search community levels"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search by level name or creator..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#10202C] border border-[#243D4F] text-sm text-[#EEF3F6]"
            />
          </div>
          <select
            aria-label="Filter difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-[#10202C] border border-[#243D4F] text-xs text-[#D6E3EB]"
          >
            <option value="all">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="normal">Normal</option>
            <option value="hard">Hard</option>
            <option value="extreme">Extreme</option>
          </select>
          <select
            aria-label="Sort community levels"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-[#10202C] border border-[#243D4F] text-xs text-[#D6E3EB]"
          >
            <option value="popular">Most Popular</option>
            <option value="liked">Most Liked</option>
            <option value="newest">Newest</option>
          </select>
          <button
            type="button"
            onClick={() => setFavoritesOnly((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
              favoritesOnly
                ? 'bg-[#2C2412] border-[#F4B942] text-[#FDE68A]'
                : 'bg-[#10202C] border-[#243D4F] text-[#B8CAD6]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Favorites</span>
          </button>
        </div>

        {notice && (
          <div className="mx-5 mt-3 px-3 py-2 rounded-lg bg-[#132533] border border-[#2B4B61] text-xs text-[#FDE68A]">
            {notice}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {!isOnline ? (
            <div className="py-12 text-center">
              <WifiOff className="w-10 h-10 text-[#94A3B8] mx-auto mb-3" />
              <p className="text-base font-bold text-[#EEF3F6]">Online Connection Required</p>
              <p className="text-xs text-[#8FA5B5] mt-1">
                Connect to browse Community Levels. You can still build and test local levels offline in the Level Creator.
              </p>
            </div>
          ) : loading ? (
            <div className="py-12 text-center text-sm text-[#9FB4C2]">Loading validated community levels...</div>
          ) : shown.length === 0 ? (
            <div className="py-12 text-center bg-[#09131B] border border-[#1D3241] rounded-xl p-6">
              <p className="text-base font-bold text-[#EEF3F6]">No Published Community Levels Yet</p>
              <p className="text-xs text-[#8FA5B5] mt-1 max-w-md mx-auto">
                SHADOW TRAP never displays fake community levels. Build, playtest, and publish your first custom level to appear here!
              </p>
              <button
                type="button"
                onClick={onOpenEditor}
                className="mt-4 px-4 py-2 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] font-bold text-xs cursor-pointer"
              >
                Create & Publish a Level
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {shown.map((rec) => (
                <div
                  key={rec.id}
                  className="bg-[#0F1E29] border border-[#243C4D] rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#EEF3F6]">{rec.title}</h3>
                        <div className="text-xs text-[#8FA5B5] mt-0.5">
                          by <span className="text-[#93C5FD] font-semibold">{rec.authorUsername}</span> ·{' '}
                          <span className="capitalize">{rec.worldId}</span>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                          rec.difficulty === 'extreme'
                            ? 'bg-[#3B1722] text-[#FDA4AF]'
                            : rec.difficulty === 'hard'
                              ? 'bg-[#362013] text-[#FDBA74]'
                              : rec.difficulty === 'easy'
                                ? 'bg-[#102E26] text-[#6EE7B7]'
                                : 'bg-[#162938] text-[#93C5FD]'
                        }`}
                      >
                        {rec.difficulty}
                      </span>
                    </div>
                    {rec.description && (
                      <p className="text-xs text-[#B6C8D4] mt-2 line-clamp-2">{rec.description}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1D3140]">
                    <div className="flex items-center gap-3 text-xs text-[#9FB4C2]">
                      <span>{rec.playCount} plays</span>
                      <button
                        type="button"
                        onClick={() => handleLike(rec)}
                        className={`flex items-center gap-1 cursor-pointer ${
                          rec.likedByMe ? 'text-[#FB7185] font-bold' : 'hover:text-white'
                        }`}
                      >
                        <Heart className="w-3.5 h-3.5" />
                        <span>{rec.likesCount}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFavorite(rec)}
                        aria-label={`Favorite ${rec.title}`}
                        className={`cursor-pointer ${
                          rec.favoritedByMe ? 'text-[#F4B942]' : 'hover:text-white'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportingLevel(rec)}
                        aria-label={`Report ${rec.title}`}
                        className="hover:text-[#FCA5A5] cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onHostCoopLevel(rec)}
                        className="px-2.5 py-1.5 rounded bg-[#182B3A] hover:bg-[#223C50] text-xs font-semibold text-[#D6E3EB] flex items-center gap-1 cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5 text-[#38BDF8]" />
                        <span>Co-op</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlay(rec)}
                        className="px-3 py-1.5 rounded bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Play</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Report Level Dialog */}
        {reportingLevel && (
          <div className="fixed inset-0 z-60 bg-black/70 flex items-center justify-center p-4">
            <form
              onSubmit={handleSubmitReport}
              className="w-full max-w-md bg-[#0C1821] border border-[#3B2630] rounded-xl p-5 space-y-3"
            >
              <h3 className="text-base font-bold text-[#FCA5A5]">
                Report Level: {reportingLevel.title}
              </h3>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value as 'inappropriate' | 'impossible' | 'spam')}
                className="w-full px-3 py-2 rounded bg-[#10202C] border border-[#2A4252] text-xs text-[#EEF3F6]"
              >
                <option value="inappropriate">Inappropriate Content</option>
                <option value="impossible">Impossible / Broken Level</option>
                <option value="spam">Spam / Duplicate</option>
              </select>
              <textarea
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value.slice(0, 300))}
                rows={3}
                placeholder="Optional details (max 300 chars)..."
                className="w-full px-3 py-2 rounded bg-[#10202C] border border-[#2A4252] text-xs text-[#EEF3F6]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportingLevel(null)}
                  className="px-3 py-1.5 rounded bg-[#162735] text-xs text-[#B8CAD6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#E11D48] hover:bg-[#F43F5E] text-white text-xs font-bold cursor-pointer"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
