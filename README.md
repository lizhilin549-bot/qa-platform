# 蟾宫问答 · 文学考研互助平台

一个轻量级考研问答平台，学生提问 → 管理员审核 → 发布解答。

---

## 🚀 部署指南（完全免费，约30分钟）

### 第一步：注册 Supabase 数据库（10分钟）

1. 打开 https://supabase.com ，点击 **Start your project**
2. 用 GitHub 账号或邮箱注册登录
3. 点 **New Project**，填写：
   - **Name**：`qa-platform`（随便填）
   - **Database Password**：设一个密码（记下来）
   - **Region**：选 **Southeast Asia (Singapore)** 或 **Northeast Asia (Tokyo)**
4. 等1-2分钟，项目创建完成
5. 进入项目后，点左侧菜单 **SQL Editor**
6. 把 `supabase-setup.sql` 文件的内容全部粘贴进去，点 **Run** 执行
7. 点左侧 **Settings** → **API**，复制两个值：
   - **Project URL**：类似 `https://xxxxx.supabase.co`
   - **anon public key**：一长串字母数字

### 第二步：注册 GitHub 并上传代码（10分钟）

1. 如果没有 GitHub 账号，去 https://github.com 注册一个
2. 登录后点右上角 **+** → **New repository**
3. 名字填 `qa-platform`，选 **Public**，点 **Create repository**
4. 在电脑上安装 Git（如果没装的话）：
   - Windows：下载 https://git-scm.com/download/win
   - Mac：终端输入 `git --version`，按提示安装
5. 打开终端/命令行，进入项目文件夹，依次执行：

```bash
cd qa-platform
git init
git add .
git commit -m "初始化项目"
git branch -M main
git remote add origin https://github.com/你的用户名/qa-platform.git
git push -u origin main
```

### 第三步：用 Vercel 部署上线（5分钟）

1. 打开 https://vercel.com ，用 GitHub 账号登录
2. 点 **Add New** → **Project**
3. 找到刚才的 `qa-platform` 仓库，点 **Import**
4. 在 **Environment Variables** 里添加两个变量：
   - `VITE_SUPABASE_URL` = 你的 Project URL
   - `VITE_SUPABASE_ANON_KEY` = 你的 anon public key
5. 点 **Deploy**，等1-2分钟
6. 部署完成！你会得到一个网址，比如 `qa-platform-xxx.vercel.app`

### 第四步：分享给学生

把网址直接发到 QQ 群、微信群，学生点链接就能用了！

---

## 📁 项目结构

```
qa-platform/
├── index.html              # 网页入口
├── package.json            # 项目依赖
├── vite.config.js          # 构建配置
├── .env.example            # 环境变量示例
├── supabase-setup.sql      # 数据库建表脚本（在Supabase后台运行）
├── README.md               # 本文件
└── src/
    ├── main.jsx            # React 入口
    ├── supabase.js         # 数据库连接配置
    └── App.jsx             # 主程序（所有功能在这里）
```

## ⚙️ 自定义

- **管理员密钥**：打开 `src/App.jsx`，第3行 `ADMIN_KEY` 改成你想要的密码
- **问题分类**：第5行 `categories` 数组，增删分类名称即可
- **回答署名**：搜索 `蟾宫缀文` 替换成你想显示的名字

## 🔒 安全说明

当前版本管理员验证是前端密钥（适合小规模使用）。如果用户量增长，建议：
1. 接入 Supabase Auth 做真正的登录系统
2. 收紧数据库 RLS 策略，只允许管理员角色执行审核/解答操作
