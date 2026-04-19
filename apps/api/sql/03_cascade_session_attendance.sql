SELECT conname
FROM pg_constraint
WHERE conrelid = 'attendances'::regclass
  AND contype = 'f'
  AND confrelid = 'sessions'::regclass;