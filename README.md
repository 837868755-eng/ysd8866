# 英语学习平台管理后台

一个功能完整的英语学习平台管理后台系统，支持用户管理、VIP管理、文件上传、支付处理等功能。

## 功能特性

### 🚀 核心功能
- **用户管理**: 用户注册、登录、资料管理、积分系统
- **VIP管理**: VIP等级管理、激活码生成、课程解锁
- **文件管理**: 单文件上传、批量文件上传、文件分类管理
- **支付系统**: 微信支付、支付宝支付集成
- **内容管理**: FAQ管理、客服管理、商务信息管理
- **学习记录**: 学生学习进度跟踪、作品管理、活动日志

### 📊 管理功能
- **数据概览**: 实时数据统计和图表展示
- **用户管理**: 用户信息查看、编辑、删除
- **VIP管理**: VIP解锁统计、激活码生成
- **文件管理**: 文件上传、下载、删除、分类
- **内容管理**: FAQ、客服、商务信息管理
- **系统设置**: 基本配置管理

## 技术栈

### 前端
- **React 18** - 现代化前端框架
- **TypeScript** - 类型安全的JavaScript
- **Tailwind CSS** - 实用优先的CSS框架
- **React Router** - 客户端路由
- **Lucide React** - 图标库

### 后端
- **Node.js** - JavaScript运行时
- **Express.js** - Web应用框架
- **TypeScript** - 类型安全的JavaScript
- **Multer** - 文件上传中间件
- **Zod** - 数据验证库

### 开发工具
- **Vite** - 构建工具
- **ESLint** - 代码检查
- **Nodemon** - 开发服务器自动重启

## 快速开始

### 环境要求
- Node.js 18+ 
- npm 或 yarn

### 安装依赖
```bash
npm install
```

### 开发环境启动
```bash
# 同时启动前端和后端开发服务器
npm run dev

# 单独启动前端
npm run client:dev

# 单独启动后端
npm run server:dev
```

### 构建生产版本
```bash
npm run build
```

### 代码检查
```bash
npm run lint
npm run check
```

## API 接口文档

### 认证相关
- `POST /api/auth/sms-code` - 发送短信验证码
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/logout` - 用户登出
- `GET /api/auth/me` - 获取当前用户信息

### 用户管理
- `GET /api/users` - 获取用户列表
- `GET /api/users/profile/:id` - 获取用户详情
- `PUT /api/users/profile/:id` - 更新用户资料
- `POST /api/users` - 创建用户
- `DELETE /api/users/:id` - 删除用户

### VIP管理
- `GET /api/vip/status/:userId` - 获取用户VIP状态
- `POST /api/vip/unlock` - 解锁VIP课程
- `GET /api/vip/points/:userId` - 获取用户积分
- `POST /api/vip/points` - 更新用户积分
- `POST /api/vip/activate` - 激活码验证
- `GET /api/vip/codes` - 获取激活码列表
- `POST /api/vip/codes` - 创建激活码

### 文件管理
- `POST /api/uploads/single` - 单文件上传
- `POST /api/uploads/batch` - 批量文件上传
- `GET /api/uploads` - 获取文件列表
- `GET /api/uploads/download/:id` - 下载文件
- `DELETE /api/uploads/:id` - 删除文件
- `GET /api/uploads/stats` - 文件统计信息

### 内容管理
- `GET /api/content/faqs` - 获取FAQ列表
- `POST /api/content/faqs` - 创建FAQ
- `PUT /api/content/faqs/:id` - 更新FAQ
- `DELETE /api/content/faqs/:id` - 删除FAQ
- `GET /api/content/services` - 获取客服信息
- `POST /api/content/services` - 创建客服信息
- `PUT /api/content/services/:id` - 更新客服信息
- `GET /api/content/business` - 获取商务信息
- `POST /api/content/business` - 创建商务信息

### 学习记录
- `GET /api/works/user/:userId` - 获取用户作品
- `POST /api/works` - 创建作品
- `GET /api/works/records/:userId` - 获取学习记录
- `POST /api/works/records` - 创建学习记录
- `GET /api/works/logs/:userId` - 获取活动日志
- `POST /api/works/logs` - 创建活动日志
- `GET /api/works/export/:userId` - 导出用户数据

### 支付相关
- `POST /api/payment/create` - 创建支付订单
- `POST /api/payment/callback` - 支付回调
- `GET /api/payment/records/:userId` - 获取支付记录
- `GET /api/payment/order/:orderId` - 获取订单详情
- `GET /api/payment/stats` - 支付统计信息

## 文件结构

```
src/
├── api/                    # 后端API代码
│   ├── routes/            # API路由
│   │   ├── auth.ts        # 认证相关
│   │   ├── users.ts       # 用户管理
│   │   ├── vip.ts         # VIP管理
│   │   ├── uploads.ts     # 文件上传
│   │   ├── content.ts     # 内容管理
│   │   ├── works.ts       # 学习记录
│   │   └── payment.ts     # 支付相关
│   ├── app.ts             # Express应用配置
│   └── server.ts          # 服务器启动文件
├── src/                   # 前端代码
│   ├── pages/             # 页面组件
│   │   └── AdminDashboard.tsx
│   ├── components/        # 通用组件
│   ├── hooks/            # 自定义Hook
│   └── lib/              # 工具函数
├── uploads/               # 上传文件存储目录
└── public/                # 静态资源
```

## 配置说明

### 环境变量
创建 `.env` 文件配置以下环境变量：

```env
PORT=3001
NODE_ENV=development
JWT_SECRET=your-jwt-secret-here
SMS_API_KEY=your-sms-api-key
WECHAT_PAY_KEY=your-wechat-pay-key
ALIPAY_KEY=your-alipay-key
```

### 文件上传配置
- 支持文件类型：PDF, Word, 文本, 图片, 视频, 音频
- 最大文件大小：50MB
- 文件存储：本地磁盘存储（生产环境建议使用云存储）

## 部署指南

### 本地开发
1. 克隆项目
2. 安装依赖：`npm install`
3. 启动开发服务器：`npm run dev`
4. 访问：http://localhost:5173

### 生产部署
1. 构建项目：`npm run build`
2. 启动生产服务器：`npm start`
3. 配置反向代理（Nginx/Apache）

### Docker部署（可选）
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3001
CMD ["npm", "start"]
```

## 贡献指南

1. Fork 项目
2. 创建特性分支：`git checkout -b feature/amazing-feature`
3. 提交更改：`git commit -m 'Add amazing feature'`
4. 推送分支：`git push origin feature/amazing-feature`
5. 创建 Pull Request

## 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 支持

如有问题或建议，请通过以下方式联系：
- 邮箱：support@englishspeed.com
- 微信：study_assistant_2024

## 更新日志

### v1.0.0 (2024-01-20)
- ✨ 初始版本发布
- 🚀 完整的用户管理系统
- 📊 管理后台界面
- 💳 VIP和积分系统
- 📁 文件上传和管理
- 💰 支付系统集成
- 📚 学习记录管理

---

**Made with ❤️ by English Speed Team**