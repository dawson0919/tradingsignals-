import { useState } from 'react';
import { Shield, Crown, Search } from 'lucide-react';
import type { Tier } from '../../types/trading';

interface MockUser {
  id: string;
  email: string;
  display_name: string;
  tier: Tier;
  is_admin: boolean;
  created_at: string;
  last_login_date: string | null;
}

const mockUsers: MockUser[] = [
  {
    id: 'u1',
    email: 'admin@example.com',
    display_name: '管理員',
    tier: 'advanced',
    is_admin: true,
    created_at: '2025-09-01T00:00:00Z',
    last_login_date: '2025-11-24',
  },
  {
    id: 'u2',
    email: 'trader1@example.com',
    display_name: 'Crypto 小王',
    tier: 'advanced',
    is_admin: false,
    created_at: '2025-09-15T00:00:00Z',
    last_login_date: '2025-11-23',
  },
  {
    id: 'u3',
    email: 'newbie@example.com',
    display_name: '新手小明',
    tier: 'basic',
    is_admin: false,
    created_at: '2025-11-01T00:00:00Z',
    last_login_date: '2025-11-22',
  },
  {
    id: 'u4',
    email: 'alice@example.com',
    display_name: 'Alice',
    tier: 'basic',
    is_admin: false,
    created_at: '2025-11-10T00:00:00Z',
    last_login_date: '2025-11-20',
  },
  {
    id: 'u5',
    email: 'bob@example.com',
    display_name: 'Bob',
    tier: 'basic',
    is_admin: false,
    created_at: '2025-11-15T00:00:00Z',
    last_login_date: null,
  },
];

export function AdminUsers() {
  const [users, setUsers] = useState<MockUser[]>(mockUsers);
  const [search, setSearch] = useState('');
  const [filterTier, setFilterTier] = useState<string>('all');

  const filteredUsers = users.filter((u) => {
    const matchSearch =
      u.display_name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    const matchTier = filterTier === 'all' || u.tier === filterTier;
    return matchSearch && matchTier;
  });

  const changeTier = (userId: string, newTier: Tier) => {
    setUsers(users.map((u) => (u.id === userId ? { ...u, tier: newTier } : u)));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">使用者管理</h1>
        <p className="text-gray-500 text-sm mt-1">管理使用者等級與權限</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p className="text-xs text-gray-500 mb-1">總使用者</p>
          <p className="text-2xl font-bold text-white">{users.length}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p className="text-xs text-gray-500 mb-1">進階會員</p>
          <p className="text-2xl font-bold text-amber-400">
            {users.filter((u) => u.tier === 'advanced').length}
          </p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p className="text-xs text-gray-500 mb-1">初級會員</p>
          <p className="text-2xl font-bold text-blue-400">
            {users.filter((u) => u.tier === 'basic').length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜尋使用者名稱或 Email..."
            className="w-full pl-10 pr-4 py-2.5 bg-gray-900 border border-gray-800 rounded-lg text-gray-200 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
        </div>
        <select
          value={filterTier}
          onChange={(e) => setFilterTier(e.target.value)}
          className="px-4 py-2.5 bg-gray-900 border border-gray-800 rounded-lg text-gray-200 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
        >
          <option value="all">全部等級</option>
          <option value="basic">初級會員</option>
          <option value="advanced">進階會員</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-500 border-b border-gray-800 bg-gray-900/50">
              <th className="text-left py-4 px-4 font-medium">使用者</th>
              <th className="text-left py-4 px-4 font-medium">等級</th>
              <th className="text-left py-4 px-4 font-medium">角色</th>
              <th className="text-left py-4 px-4 font-medium">最後登入</th>
              <th className="text-left py-4 px-4 font-medium">註冊時間</th>
              <th className="text-right py-4 px-4 font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => (
              <tr
                key={user.id}
                className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors"
              >
                <td className="py-4 px-4">
                  <div>
                    <p className="text-gray-200 font-medium">{user.display_name}</p>
                    <p className="text-gray-600 text-xs">{user.email}</p>
                  </div>
                </td>
                <td className="py-4 px-4">
                  {user.tier === 'advanced' ? (
                    <span className="flex items-center gap-1 text-amber-400 text-xs">
                      <Crown className="w-3 h-3" /> 進階
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-gray-400 text-xs">
                      <Shield className="w-3 h-3" /> 初級
                    </span>
                  )}
                </td>
                <td className="py-4 px-4">
                  {user.is_admin ? (
                    <span className="text-orange-400 text-xs bg-orange-500/10 px-2 py-0.5 rounded">
                      管理員
                    </span>
                  ) : (
                    <span className="text-gray-500 text-xs">一般會員</span>
                  )}
                </td>
                <td className="py-4 px-4 text-gray-500">
                  {user.last_login_date
                    ? new Date(user.last_login_date).toLocaleDateString('zh-TW')
                    : '尚未登入'}
                </td>
                <td className="py-4 px-4 text-gray-500">
                  {new Date(user.created_at).toLocaleDateString('zh-TW')}
                </td>
                <td className="py-4 px-4 text-right">
                  <select
                    value={user.tier}
                    onChange={(e) => changeTier(user.id, e.target.value as Tier)}
                    className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-gray-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="basic">初級會員</option>
                    <option value="advanced">進階會員</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
