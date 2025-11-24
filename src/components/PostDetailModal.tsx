import { useState, useEffect } from 'react';
import { X, Send, Lock, Coins } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

interface Comment {
  id: string;
  content: string;
  created_at: string;
  profiles: {
    display_name: string;
    is_admin: boolean;
  };
}

interface Poll {
  id: string;
  question: string;
  poll_options: Array<{
    id: string;
    option_text: string;
    votes_count: number;
  }>;
}

interface Post {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  is_pinned: boolean;
  is_free: boolean;
  points_required: number;
  user_id: string;
  created_at: string;
  profiles: {
    display_name: string;
    avatar_url: string | null;
    is_admin: boolean;
  };
}

interface PostDetailModalProps {
  post: Post;
  onClose: () => void;
  onSubscribe?: () => void;
}

export function PostDetailModal({ post, onClose, onSubscribe }: PostDetailModalProps) {
  const { user, profile, refreshProfile } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [poll, setPoll] = useState<Poll | null>(null);
  const [userVote, setUserVote] = useState<string | null>(null);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);

  const isOwner = user?.id === post.user_id;
  const canView = post.is_free || isSubscribed || isOwner;

  useEffect(() => {
    checkSubscription();
    loadComments();
    loadPoll();
  }, [post.id]);

  const checkSubscription = async () => {
    if (!user || post.is_free || isOwner) {
      setIsSubscribed(true);
      return;
    }

    const { data } = await supabase
      .from('subscriptions')
      .select('id')
      .eq('user_id', user.id)
      .eq('post_id', post.id)
      .maybeSingle();

    setIsSubscribed(!!data);
  };

  const handleSubscribe = async () => {
    if (!user) return;

    if (profile && profile.points < post.points_required) {
      alert(`點數不足！需要 ${post.points_required} 點數，目前僅有 ${profile.points} 點數。`);
      return;
    }

    setSubscribing(true);
    try {
      const { data, error } = await supabase.rpc('subscribe_to_post', {
        p_post_id: post.id,
        p_user_id: user.id,
      });

      if (error) throw error;

      const result = data as { success: boolean; error?: string };

      if (!result.success) {
        throw new Error(result.error || '訂閱失敗');
      }

      await refreshProfile();
      setIsSubscribed(true);
      onSubscribe?.();
      alert('訂閱成功！');
    } catch (err: any) {
      console.error('Error subscribing:', err);
      alert(err.message || '訂閱失敗，請重試');
    } finally {
      setSubscribing(false);
    }
  };

  const loadComments = async () => {
    const { data, error } = await supabase
      .from('comments')
      .select(`
        id,
        content,
        created_at,
        profiles (display_name, is_admin)
      `)
      .eq('post_id', post.id)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setComments(data as any);
    }
  };

  const loadPoll = async () => {
    const { data, error } = await supabase
      .from('polls')
      .select(`
        id,
        question,
        poll_options (id, option_text, votes_count)
      `)
      .eq('post_id', post.id)
      .maybeSingle();

    if (!error && data) {
      setPoll(data as any);
      if (user) {
        const { data: voteData } = await supabase
          .from('poll_votes')
          .select('option_id')
          .eq('poll_id', data.id)
          .eq('user_id', user.id)
          .maybeSingle();

        if (voteData) {
          setUserVote(voteData.option_id);
        }
      }
    }
  };

  const handleVote = async (optionId: string) => {
    if (!user || !poll) return;

    try {
      if (userVote) {
        await supabase
          .from('poll_votes')
          .delete()
          .eq('poll_id', poll.id)
          .eq('user_id', user.id);
      }

      if (userVote !== optionId) {
        await supabase
          .from('poll_votes')
          .insert({
            poll_id: poll.id,
            option_id: optionId,
            user_id: user.id,
          });
        setUserVote(optionId);
      } else {
        setUserVote(null);
      }

      loadPoll();
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newComment.trim()) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('comments')
        .insert({
          post_id: post.id,
          user_id: user.id,
          content: newComment.trim(),
        });

      if (error) throw error;

      setNewComment('');
      loadComments();
    } catch (error) {
      console.error('Error adding comment:', error);
      alert('留言失敗，請重試');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-TW', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const totalVotes = poll?.poll_options.reduce((sum, opt) => sum + opt.votes_count, 0) || 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">文章詳情</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold text-lg">
                {post.profiles.display_name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-semibold text-gray-900">{post.profiles.display_name}</h3>
                  {post.profiles.is_admin && (
                    <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full font-medium">
                      版主
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500">{formatDate(post.created_at)}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2 mb-3">
              <h1 className="text-2xl font-bold text-gray-900">{post.title}</h1>
              {!post.is_free && (
                <span className="inline-flex items-center space-x-1 bg-orange-100 text-orange-700 text-xs px-2 py-1 rounded-full font-medium">
                  <Lock className="w-3 h-3" />
                  <span>{post.points_required} 點數</span>
                </span>
              )}
            </div>

            {!canView ? (
              <div className="bg-gradient-to-br from-orange-50 to-yellow-50 border-2 border-orange-200 rounded-xl p-8 text-center">
                <Lock className="w-16 h-16 text-orange-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-gray-900 mb-2">訂閱後查看完整內容</h3>
                <p className="text-gray-600 mb-4">此文章需要 {post.points_required} 點數訂閱</p>
                <div className="flex items-center justify-center space-x-2 text-sm text-gray-600 mb-6">
                  <Coins className="w-4 h-4" />
                  <span>您目前有 {profile?.points || 0} 點數</span>
                </div>
                <button
                  onClick={handleSubscribe}
                  disabled={subscribing || (profile && profile.points < post.points_required)}
                  className="px-8 py-3 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {subscribing ? '訂閱中...' : `使用 ${post.points_required} 點數訂閱`}
                </button>
                {profile && profile.points < post.points_required && (
                  <p className="text-sm text-red-600 mt-3">點數不足，請先購買點數</p>
                )}
              </div>
            ) : (
              <>
                <p className="text-gray-700 whitespace-pre-wrap mb-4">{post.content}</p>
                {post.image_url && (
                  <img
                    src={post.image_url}
                    alt="Post image"
                    className="w-full rounded-lg mb-4"
                  />
                )}
              </>
            )}
          </div>

          {poll && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 mb-4">{poll.question}</h3>
              <div className="space-y-3">
                {poll.poll_options.map((option) => {
                  const percentage = totalVotes > 0 ? (option.votes_count / totalVotes) * 100 : 0;
                  const isSelected = userVote === option.id;

                  return (
                    <button
                      key={option.id}
                      onClick={() => handleVote(option.id)}
                      className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium text-gray-900">{option.option_text}</span>
                        <span className="text-sm text-gray-600">{option.votes_count} 票</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <div className="text-xs text-gray-500 mt-1">{percentage.toFixed(1)}%</div>
                    </button>
                  );
                })}
              </div>
              <p className="text-sm text-gray-500 mt-3">總投票數：{totalVotes}</p>
            </div>
          )}

          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              留言 ({comments.length})
            </h3>

            <form onSubmit={handleAddComment} className="mb-6">
              <div className="flex space-x-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center text-white font-semibold">
                  {profile?.display_name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 flex space-x-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="寫下您的留言..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading || !newComment.trim()}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </form>

            <div className="space-y-4">
              {comments.map((comment) => (
                <div key={comment.id} className="flex space-x-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-500 to-gray-600 flex items-center justify-center text-white font-semibold text-sm">
                    {comment.profiles.display_name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-semibold text-gray-900 text-sm">
                          {comment.profiles.display_name}
                        </span>
                        {comment.profiles.is_admin && (
                          <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full font-medium">
                            版主
                          </span>
                        )}
                      </div>
                      <p className="text-gray-700 text-sm">{comment.content}</p>
                    </div>
                    <p className="text-xs text-gray-500 mt-1 ml-3">
                      {formatDate(comment.created_at)}
                    </p>
                  </div>
                </div>
              ))}

              {comments.length === 0 && (
                <p className="text-center text-gray-500 py-8">尚無留言，成為第一個留言的人！</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
