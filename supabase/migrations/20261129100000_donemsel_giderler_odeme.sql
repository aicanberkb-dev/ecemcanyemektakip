-- SGK ve benzeri dönemsel giderlerde ödeme işareti günlük masrafa
-- düşmüyordu; bağlantı sütunu eklendi. Kiralar, senetler ve faturalardaki
-- kurgunun aynısı: işaret kalkınca defterdeki satır da siliniyor.
alter table public.donemsel_giderler
  add column if not exists odeme_tarihi date,
  add column if not exists gider_id uuid
    references public.gunluk_gider(id) on delete set null;

create index if not exists donemsel_giderler_gider_id_idx
  on public.donemsel_giderler (gider_id);
