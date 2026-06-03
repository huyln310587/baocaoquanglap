-- V18: Chuyển/gộp chỉ tiêu từ nhân viên trùng tên sang nhân viên nhóm Quảng Lập/Proh.
-- Dùng khi trước đây anh có 2 dòng nhân viên riêng Quảng Lập và Proh,
-- sau đó đổi thành 1 dòng chung Quảng Lập/Proh nên % của nhân viên bị 0.

insert into public.monthly_targets (
  id,
  employee_id,
  target_month,
  development_target,
  fiber_target,
  mytv_target,
  mesh_target,
  camera_target,
  renewal_target,
  payment_target
)
select
  gen_random_uuid(),
  main_emp.id as employee_id,
  old_targets.target_month,
  sum(coalesce(old_targets.development_target, 0)) as development_target,
  sum(coalesce(old_targets.fiber_target, 0)) as fiber_target,
  sum(coalesce(old_targets.mytv_target, 0)) as mytv_target,
  sum(coalesce(old_targets.mesh_target, 0)) as mesh_target,
  sum(coalesce(old_targets.camera_target, 0)) as camera_target,
  sum(coalesce(old_targets.renewal_target, 0))::integer as renewal_target,
  sum(coalesce(old_targets.payment_target, 0))::integer as payment_target
from public.employees main_emp
join public.employees old_emp
  on lower(trim(old_emp.name)) = lower(trim(main_emp.name))
 and old_emp.id <> main_emp.id
join public.monthly_targets old_targets
  on old_targets.employee_id = old_emp.id
where main_emp.area = 'Quảng Lập/Proh'
group by main_emp.id, old_targets.target_month
on conflict (employee_id, target_month) do update
set
  development_target = case
    when coalesce(public.monthly_targets.development_target, 0) = 0 then excluded.development_target
    else public.monthly_targets.development_target
  end,
  fiber_target = case
    when coalesce(public.monthly_targets.fiber_target, 0) = 0 then excluded.fiber_target
    else public.monthly_targets.fiber_target
  end,
  mytv_target = case
    when coalesce(public.monthly_targets.mytv_target, 0) = 0 then excluded.mytv_target
    else public.monthly_targets.mytv_target
  end,
  mesh_target = case
    when coalesce(public.monthly_targets.mesh_target, 0) = 0 then excluded.mesh_target
    else public.monthly_targets.mesh_target
  end,
  camera_target = case
    when coalesce(public.monthly_targets.camera_target, 0) = 0 then excluded.camera_target
    else public.monthly_targets.camera_target
  end;

-- Kiểm tra kết quả sau khi chạy:
select
  e.name,
  e.area,
  t.target_month,
  t.development_target,
  t.fiber_target,
  t.mytv_target,
  t.mesh_target,
  t.camera_target
from public.monthly_targets t
join public.employees e on e.id = t.employee_id
where e.area = 'Quảng Lập/Proh'
order by t.target_month desc, e.name;
