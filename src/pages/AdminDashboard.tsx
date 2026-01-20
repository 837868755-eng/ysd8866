import React, { useState, useEffect } from 'react';
import { Users, CreditCard, FileText, Settings, BarChart3, Upload, MessageSquare, HelpCircle, BookOpen, Award, DollarSign, Eye, Edit, Trash2, Plus, Search, Filter, Download, RefreshCw } from 'lucide-react';

interface User {
  id: string;
  phone: string;
  nickname: string;
  age: number | null;
  learningGoal: string;
  joinTime: string;
  points: number;
  vipLevel: number;
  isActive: boolean;
}

interface VipUnlock {
  id: string;
  userId: string;
  gradeId: string;
  courseType: string;
  unlockedAt: string;
}

interface FileUpload {
  id: string;
  title: string;
  originalName: string;
  category: string;
  grade: string;
  size: number;
  downloadCount: number;
  uploadedAt: string;
}

interface PaymentRecord {
  id: string;
  userId: string;
  amount: number;
  description: string;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [users, setUsers] = useState<User[]>([]);
  const [vipUnlocks, setVipUnlocks] = useState<VipUnlock[]>([]);
  const [files, setFiles] = useState<FileUpload[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  // API base URL
  const API_BASE = '/api';

  // Fetch data functions
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/users`);
      const data = await response.json();
      if (data.success) {
        setUsers(data.data.users);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchVipUnlocks = async () => {
    try {
      const response = await fetch(`${API_BASE}/vip/codes`);
      const data = await response.json();
      if (data.success) {
        setVipUnlocks(data.data.codes);
      }
    } catch (error) {
      console.error('Error fetching VIP unlocks:', error);
    }
  };

  const fetchFiles = async () => {
    try {
      const response = await fetch(`${API_BASE}/uploads`);
      const data = await response.json();
      if (data.success) {
        setFiles(data.data.files);
      }
    } catch (error) {
      console.error('Error fetching files:', error);
    }
  };

  const fetchPayments = async () => {
    try {
      const response = await fetch(`${API_BASE}/payment/stats`);
      const data = await response.json();
      if (data.success) {
        // Mock payment records for display
        setPayments([
          {
            id: '1',
            userId: '1',
            amount: 99.00,
            description: 'VIP解锁 - 小学同步P1A',
            paymentMethod: 'wechat',
            status: 'completed',
            createdAt: '2024-01-15 10:30:00'
          }
        ]);
      }
    } catch (error) {
      console.error('Error fetching payments:', error);
    }
  };

  // Handle file upload
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('metadata', JSON.stringify({
      title: file.name,
      description: 'Uploaded file',
      category: 'study',
      grade: 'p1'
    }));

    try {
      const response = await fetch(`${API_BASE}/uploads/single`, {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      if (result.success) {
        alert('File uploaded successfully!');
        fetchFiles();
      } else {
        alert('Upload failed: ' + result.message);
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Upload failed');
    } finally {
      setSelectedFile(null);
      setUploadProgress(0);
    }
  };

  // Handle batch file upload
  const handleBatchUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const formData = new FormData();
    const metadata = [];

    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
      metadata.push({
        title: files[i].name,
        description: 'Batch uploaded file',
        category: 'study',
        grade: 'p1'
      });
    }

    formData.append('metadata', JSON.stringify(metadata));

    try {
      const response = await fetch(`${API_BASE}/uploads/batch`, {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      if (result.success) {
        alert(`Batch upload completed: ${result.data.length} files uploaded successfully!`);
        fetchFiles();
      } else {
        alert('Batch upload failed: ' + result.message);
      }
    } catch (error) {
      console.error('Batch upload error:', error);
      alert('Batch upload failed');
    }
  };

  // Initialize data
  useEffect(() => {
    fetchUsers();
    fetchFiles();
  }, []);

  // Tab content components
  const OverviewTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">总用户数</p>
              <p className="text-2xl font-bold text-gray-900">{users.length}</p>
            </div>
            <Users className="h-8 w-8 text-blue-500" />
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">总积分</p>
              <p className="text-2xl font-bold text-gray-900">
                {users.reduce((sum, user) => sum + user.points, 0)}
              </p>
            </div>
            <Award className="h-8 w-8 text-green-500" />
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">上传文件</p>
              <p className="text-2xl font-bold text-gray-900">{files.length}</p>
            </div>
            <Upload className="h-8 w-8 text-purple-500" />
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">总收入</p>
              <p className="text-2xl font-bold text-gray-900">¥{payments.reduce((sum, payment) => sum + payment.amount, 0).toFixed(2)}</p>
            </div>
            <DollarSign className="h-8 w-8 text-yellow-500" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">最近用户</h3>
          <div className="space-y-3">
            {users.slice(0, 5).map((user) => (
              <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{user.nickname}</p>
                  <p className="text-sm text-gray-600">{user.phone}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">{user.points} 积分</p>
                  <p className="text-xs text-gray-500">{user.joinTime}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">最近交易</h3>
          <div className="space-y-3">
            {payments.slice(0, 5).map((payment) => (
              <div key={payment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{payment.description}</p>
                  <p className="text-sm text-gray-600">用户ID: {payment.userId}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">¥{payment.amount}</p>
                  <p className="text-xs text-gray-500">{payment.createdAt}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const UsersTab = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">用户管理</h2>
        <div className="flex space-x-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="搜索用户..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center">
            <Plus className="h-4 w-4 mr-2" />
            添加用户
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">用户</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">手机号</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">积分</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">VIP等级</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="text-sm font-medium text-gray-900">{user.nickname}</div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.phone}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.points}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    user.vipLevel > 0 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    VIP {user.vipLevel}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {user.isActive ? '活跃' : '禁用'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex space-x-2">
                    <button className="text-blue-600 hover:text-blue-900">
                      <Edit className="h-4 w-4" />
                    </button>
                    <button className="text-red-600 hover:text-red-900">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const VipTab = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">VIP管理</h2>
        <button className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center">
          <Plus className="h-4 w-4 mr-2" />
          创建激活码
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">VIP解锁统计</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">总解锁次数:</span>
              <span className="font-semibold">{vipUnlocks.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">同步课解锁:</span>
              <span className="font-semibold">{vipUnlocks.filter(v => v.courseType === 'sync').length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">自选课解锁:</span>
              <span className="font-semibold">{vipUnlocks.filter(v => v.courseType === 'self').length}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">快速解锁</h3>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="输入用户ID"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
              <option value="">选择课程类型</option>
              <option value="sync">同步课</option>
              <option value="self">自选课</option>
            </select>
            <input
              type="text"
              placeholder="输入年级ID (如: p1a)"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700">
              解锁VIP
            </button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">激活码生成</h3>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="激活码 (如: VIP2024)"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <textarea
              placeholder="解锁的年级ID (每行一个)"
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700">
              生成激活码
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const UploadsTab = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">文件管理</h2>
        <div className="flex space-x-4">
          <label className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 cursor-pointer flex items-center">
            <Upload className="h-4 w-4 mr-2" />
            上传文件
            <input
              type="file"
              onChange={handleFileUpload}
              className="hidden"
              accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.gif,.mp4,.mp3,.wav"
            />
          </label>
          <label className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 cursor-pointer flex items-center">
            <Plus className="h-4 w-4 mr-2" />
            批量上传
            <input
              type="file"
              multiple
              onChange={handleBatchUpload}
              className="hidden"
              accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.gif,.mp4,.mp3,.wav"
            />
          </label>
        </div>
      </div>

      {selectedFile && (
        <div className="bg-blue-50 p-4 rounded-lg">
          <p className="text-blue-800">正在上传: {selectedFile.name}</p>
          <div className="mt-2 bg-blue-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            ></div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">文件名</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">分类</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">年级</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">大小</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">下载次数</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">上传时间</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {files.map((file) => (
              <tr key={file.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">{file.title}</div>
                  <div className="text-sm text-gray-500">{file.originalName}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                    {file.category}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{file.grade}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{file.downloadCount}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{file.uploadedAt}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex space-x-2">
                    <button className="text-blue-600 hover:text-blue-900">
                      <Eye className="h-4 w-4" />
                    </button>
                    <button className="text-green-600 hover:text-green-900">
                      <Download className="h-4 w-4" />
                    </button>
                    <button className="text-red-600 hover:text-red-900">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const tabs = [
    { id: 'overview', name: '概览', icon: BarChart3 },
    { id: 'users', name: '用户管理', icon: Users },
    { id: 'vip', name: 'VIP管理', icon: CreditCard },
    { id: 'uploads', name: '文件管理', icon: Upload },
    { id: 'content', name: '内容管理', icon: FileText },
    { id: 'settings', name: '系统设置', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="flex">
        {/* Sidebar */}
        <div className="w-64 bg-white shadow-lg">
          <div className="p-6">
            <h1 className="text-2xl font-bold text-gray-900">管理后台</h1>
            <p className="text-sm text-gray-600 mt-1">英语学习平台</p>
          </div>
          <nav className="mt-6">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center px-6 py-3 text-left hover:bg-gray-50 ${
                    activeTab === tab.id
                      ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                      : 'text-gray-700'
                  }`}
                >
                  <Icon className="h-5 w-5 mr-3" />
                  {tab.name}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Main content */}
        <div className="flex-1 p-8">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900">
              {tabs.find(tab => tab.id === activeTab)?.name}
            </h2>
            <p className="text-gray-600 mt-1">管理您的英语学习平台</p>
          </div>

          {/* Tab content */}
          {activeTab === 'overview' && <OverviewTab />}
          {activeTab === 'users' && <UsersTab />}
          {activeTab === 'vip' && <VipTab />}
          {activeTab === 'uploads' && <UploadsTab />}
          {activeTab === 'content' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900">内容管理</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-lg shadow-md">
                  <HelpCircle className="h-8 w-8 text-blue-500 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">FAQ管理</h3>
                  <p className="text-gray-600 mb-4">管理常见问题解答</p>
                  <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
                    管理FAQ
                  </button>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md">
                  <MessageSquare className="h-8 w-8 text-green-500 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">客服管理</h3>
                  <p className="text-gray-600 mb-4">管理客服联系方式</p>
                  <button className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
                    管理客服
                  </button>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md">
                  <BookOpen className="h-8 w-8 text-purple-500 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">商务管理</h3>
                  <p className="text-gray-600 mb-4">管理商务合作信息</p>
                  <button className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700">
                    管理商务
                  </button>
                </div>
              </div>
            </div>
          )}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900">系统设置</h2>
              <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">基本设置</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">网站名称</label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      defaultValue="英语学习平台"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">网站描述</label>
                    <textarea
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      defaultValue="专业的英语学习平台，提供同步课程和个性化学习方案。"
                    />
                  </div>
                  <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
                    保存设置
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;