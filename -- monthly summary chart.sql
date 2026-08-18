-- monthly summary chart 
select extract(month from order_date_time ) as month , count(*) as number_of_sales
from orders group by 1 order by 1


---daily summary chart 
---report date 2026-5-30
select extract(day from order_date_time), count(*)
from orders 
where order_date_time>=date_trunc('month',date '2026-05-30')
and order_date_time <= '2026-05-30'
group by 1 order by 1

--- kpi matrix card 
---todays sale and revenue 
--- mtd sale and revenue
---prev month same day
---prev month sales and revenue
with base as (
  select order_date_time as date , amount-discount_amount as revenue from orders
  where order_date_time between (date_trunc('month',date '2026-05-30') - interval '1 month') and '2026-05-30'
)
select 
--- tdy sale and revenue
count(*) filter (where date='2026-05-30') as todays_sales,
sum(revenue) filter (where date='2026-05-30') as todays_revenue,
---- mtd sales and revenue
count(*) filter(where date>=date_trunc('month',date '2026-05-30')) as mtd_sales,
sum(revenue) filter(where date>=date_trunc('month',date '2026-05-30')) as mtd_revenue,
-- prev month same day
count(*) filter(where date<= date '2026-05-30'-interval '1 month') as prev_same_day_sales,
sum(revenue) filter(where date<= date '2026-05-30'-interval '1 month') as prev_same_day_revenue,
--prev month complete
count(*) filter(where date<date_trunc('month',date '2026-05-30') ) as prev_sales,
sum(revenue) filter(where date<date_trunc('month',date '2026-05-30') ) as prev_revenue
from base