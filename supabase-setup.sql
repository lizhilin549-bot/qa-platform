-- ============================================
--  蟾宫问答 · 数据库建表脚本
--  在 Supabase 后台 → SQL Editor 里粘贴运行即可
-- ============================================

-- 问答表
create table questions (
  id bigint generated always as identity primary key,
  name text default '匿名同学',
  category text not null default '其他',
  title text not null,
  content text not null,
  status text not null default 'pending',
  answer text default '',
  answered_by text default '',
  created_at timestamptz default now(),
  answered_at timestamptz
);

-- 开启行级安全（RLS）
alter table questions enable row level security;

-- 策略1：所有人可以读取已发布的问题
create policy "公开读取已发布问题"
  on questions for select
  using (status in ('approved', 'answered'));

-- 策略2：所有人可以提交新问题
create policy "允许提交问题"
  on questions for insert
  with check (status = 'pending');

-- 策略3：管理操作（审核、解答、删除）通过 service_role 或自定义验证
--         这里用一个简单方案：允许 anon 用户做所有更新/删除
--         生产环境建议改用 Supabase Auth + 管理员角色
create policy "允许更新"
  on questions for update
  using (true);

create policy "允许删除"
  on questions for delete
  using (true);

-- 创建索引加速查询
create index idx_questions_status on questions(status);
create index idx_questions_category on questions(category);
create index idx_questions_created on questions(created_at desc);
