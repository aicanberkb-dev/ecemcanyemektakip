'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useActionState, useEffect, useMemo, useState } from 'react'

import { useBugun, useBugunTarihi } from '@/components/BugunSaglayici'
import { OdemeYontemiSecici } from '@/components/OdemeYontemiSecici'
import { OgrenciSecici, type SeciliOgrenci } from '@/components/OgrenciSecici'
import { TaksitRozeti, type TaksitBilgisi } from '@/components/TaksitRozeti'
import { para, tarih as tarihBicim } from '@/lib/format'
import { supabaseBrowser } from '@/lib/supabase/client'
import type { OdemeYontemi, Transaction } from '@/lib/types'

import { tahsilatEkle, type IslemDurumu } from '../../islem-actions'
import { SonTahsilatlar } from './SonTahsilatlar'

/**
 * Yalnızca tahsilat (para girişi) alır. Yemek kaydı bu ekranda yapılmaz:
 * bugünkü öğünler Yemekhane, geçmiş tarihler Toplu Giriş ekranından girilir.
 */
export function IslemFormu({
  okulId,
  baslangic,
  taksitler,
}: {
  okulId: string
  baslangic: SeciliOgrenci | null
  /** öğrenci id → aylıkçının taksit durumu (aktif sezon) */
  taksitler: Record<string, TaksitBilgisi>
}) {
  const router = useRouter()
  const supabase = useMemo(() => supabaseBrowser(), [])

  const [ogrenci, setOgrenci] = useState<SeciliOgrenci | null>(baslangic)
  const [yontem, setYontem] = useState<OdemeYontemi | null>(null)
  // Mükerrer kontrolü için tarih ve tutar kontrollü tutulur. Tarih bugünle
  // gelir; sekme gece açık kalsa da ertesi gün kendiliğinden bugüne geçer.
  const bugun = useBugun()
  const [tarih, setTarih] = useBugunTarihi()
  const [tutar, setTutar] = useState('')
  // Eksi kayıt: yanlış girilmiş bir ödemeyi geri almak ya da öğrenciyi
  // bilerek borca düşürmek için. Varsayılan kapalı — her tahsilattan sonra
  // da kapanıyor, bir sonraki ödeme yanlışlıkla eksiye yazılmasın.
  const [eksi, setEksi] = useState(false)
  const [durum, gonder, bekliyor] = useActionState(tahsilatEkle, {} as IslemDurumu)

  // Geçmiş tahsilatlar burada tutuluyor: hem alttaki listeyi besliyor hem de
  // kaydetmeden önce "aynı güne ödeme var mı" kontrolünü mümkün kılıyor.
  const [gecmis, setGecmis] = useState<{ studentId: string | null; kayitlar: Transaction[] }>({
    studentId: null,
    kayitlar: [],
  })

  const studentId = ogrenci?.student_id ?? null

  useEffect(() => {
    if (!studentId) return

    let iptal = false
    supabase
      .from('transactions')
      .select('*')
      .eq('student_id', studentId)
      .eq('tip', 'tahsilat')
      .order('tarih', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (!iptal) setGecmis({ studentId, kayitlar: (data ?? []) as Transaction[] })
      })

    return () => {
      iptal = true
    }
  }, [studentId, supabase, durum.zaman])

  // Kayıttan sonra bakiye sunucudan geldiği gibi yazılır; öğrenci seçili kalır.
  // Taksit durumu sayfadan geldiği için sayfa da yenilenir: alınan taksit
  // hemen "ödendi" görünsün.
  const [islenenZaman, setIslenenZaman] = useState<number | undefined>(undefined)
  if (durum.zaman && durum.zaman !== islenenZaman) {
    setIslenenZaman(durum.zaman)
    if (durum.yeniBakiye !== undefined && ogrenci) {
      setOgrenci({ ...ogrenci, kalan: durum.yeniBakiye })
    }
    setTutar('')
    setEksi(false)
    // Her kayıttan sonra tarih yeniden bugün: elle değiştirilen tarih
    // sonraki tahsilata taşınmasın
    setTarih(bugun)
  }
  useEffect(() => {
    if (durum.zaman) router.refresh()
  }, [durum.zaman, router])

  const kayitlar = gecmis.studentId === studentId ? gecmis.kayitlar : []
  const ayniGun = kayitlar.filter((k) => k.tarih === tarih)

  /**
   * Aynı güne zaten ödeme varsa onay ister.
   *
   * Aynı gün ikinci bir ödeme almak mümkün, o yüzden hata değil uyarı: en sık
   * karşılaşılan durum tarihi değiştirmeyi unutmak.
   */
  function gondermedenOnce(e: React.FormEvent<HTMLFormElement>) {
    // Eksi kayıtta aynı güne ödeme bulunması beklenen durum: zaten çoğu zaman
    // o günkü yanlış ödeme düzeltiliyor. Uyarı burada gürültü olur.
    if (eksi || ayniGun.length === 0) return
    const toplam = ayniGun.reduce((t, k) => t + Number(k.tutar), 0)
    const onay = confirm(
      `${ogrenci?.ad_soyad ?? 'Bu öğrenci'} için ${tarihBicim(tarih)} tarihine zaten ` +
        `${ayniGun.length} ödeme girilmiş (toplam ${para(toplam)}).\n\n` +
        'Tarihi değiştirmeyi unutmuş olabilirsiniz.\nYine de kaydedilsin mi?',
    )
    if (!onay) e.preventDefault()
  }

  return (
    <div className="kart space-y-5 p-6">
      <form action={gonder} onSubmit={gondermedenOnce} className="space-y-4">
        <div>
          <label className="etiket">Öğrenci *</label>
          <OgrenciSecici
            okulId={okulId}
            baslangic={baslangic}
            bakiye={ogrenci?.kalan}
            onSecim={setOgrenci}
          />
          {durum.alanlar?.student_id && <p className="hata">{durum.alanlar.student_id}</p>}
          {ogrenci && (
            <OdemeDurumu ogrenci={ogrenci} taksit={taksitler[ogrenci.student_id]} />
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="etiket" htmlFor="tarih">
              Tarih *
            </label>
            <input
              id="tarih"
              type="date"
              name="tarih"
              value={tarih}
              onChange={(e) => setTarih(e.target.value)}
              className={`girdi ${ayniGun.length > 0 ? 'border-amber-400' : ''}`}
            />
            {durum.alanlar?.tarih && <p className="hata">{durum.alanlar.tarih}</p>}
            {ayniGun.length > 0 && (
              <p className="mt-1 text-xs font-medium text-amber-700">
                Bu tarihe {ayniGun.length} ödeme girilmiş
              </p>
            )}
          </div>

          <div>
            <label className="etiket" htmlFor="tutar">
              {eksi ? 'Düşülecek Tutar (₺) *' : 'Alınan Tutar (₺) *'}
            </label>
            <input
              id="tutar"
              name="tutar"
              inputMode="decimal"
              placeholder="0,00"
              value={tutar}
              onChange={(e) => setTutar(e.target.value)}
              className={`girdi ${eksi ? 'border-red-400 bg-red-50' : ''}`}
            />
            {durum.alanlar?.tutar && <p className="hata">{durum.alanlar.tutar}</p>}
            {eksi && (
              <p className="mt-1 text-xs font-medium text-red-700">
                Tutarı artı girin, eksiye sistem çevirir
              </p>
            )}
          </div>
        </div>

        {/*
          Eksi kayıt tiki. Varsayılan kapalı ve her kayıttan sonra kapanıyor:
          açık unutulursa bir sonraki gerçek tahsilat bakiyeden düşerdi.
        */}
        <label
          className={`flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2.5 ${
            eksi ? 'border-red-300 bg-red-50' : 'border-cizgi bg-white'
          }`}
        >
          <input
            type="checkbox"
            name="eksi"
            checked={eksi}
            onChange={(e) => {
              setEksi(e.target.checked)
              // Seçici gizlenince kendi iç durumunu kaybediyor; buradaki
              // seçim kalsaydı tik geri kapatıldığında buton açık görünür
              // ama forma ödeme yöntemi gitmezdi.
              setYontem(null)
            }}
            className="mt-0.5"
          />
          <span className="text-sm">
            <span className={`font-semibold ${eksi ? 'text-red-800' : 'text-slate-800'}`}>
              Eksi kayıt — bakiyeden düş
            </span>
            <span className="mt-0.5 block text-xs text-solgun">
              Yanlış girilmiş bir ödemeyi geri almak ya da öğrenciyi borca düşürmek için.
              Veliye elden para iadesi yapıldıysa bunu değil, öğrenci sayfasındaki
              iade işlemini kullanın.
            </span>
          </span>
        </label>

        {/*
          Eksi kayıtta ödeme yöntemi sorulmuyor: ortada elden ya da havaleyle
          alınan para yok, bakiye düzeltiliyor. Gerçek tahsilatta zorunluluk
          aynen duruyor.
        */}
        {!eksi && (
          <div>
            <label className="etiket">Ödeme Yöntemi *</label>
            <OdemeYontemiSecici onSecim={setYontem} />
            {durum.alanlar?.odeme_yontemi && (
              <p className="hata">{durum.alanlar.odeme_yontemi}</p>
            )}
          </div>
        )}

        <div>
          <label className="etiket" htmlFor="aciklama">
            Açıklama
          </label>
          <input
            id="aciklama"
            name="aciklama"
            className="girdi"
            placeholder="ör. Ekim taksiti, elden"
          />
        </div>

        {durum.hata && (
          <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{durum.hata}</p>
        )}
        {durum.basari && (
          <p className="rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {durum.basari}
          </p>
        )}

        <button
          className={eksi ? 'btn-birincil bg-red-600 hover:bg-red-700' : 'btn-birincil'}
          disabled={bekliyor || !ogrenci || (!eksi && !yontem)}
        >
          {bekliyor ? 'Kaydediliyor…' : eksi ? 'Eksi Kaydı İşle' : 'Tahsilatı Kaydet'}
        </button>
        {!eksi && !yontem && ogrenci && (
          <p className="text-xs text-solgun">Kaydetmek için ödeme yöntemini seçin.</p>
        )}
      </form>

      <SonTahsilatlar
        studentId={studentId}
        tarih={tarih}
        tutar={tutar}
        kayitlar={kayitlar}
        yukleniyor={!!studentId && gecmis.studentId !== studentId}
      />

      <p className="border-t border-cizgi pt-4 text-sm text-solgun">
        Yemek kaydı bu ekrandan girilmez. Bugünkü öğünler için{' '}
        <Link href="/pos" className="text-vurgu hover:underline">
          Yemekhane
        </Link>
        , geçmiş bir tarih için{' '}
        <Link href="/toplu" className="text-vurgu hover:underline">
          Toplu Giriş
        </Link>{' '}
        ekranını kullanın.
      </p>
    </div>
  )
}

/**
 * Tahsilat almadan önce öğrencinin ne kadar ödemesi gerektiği.
 *
 * Günlükçüde ölçü bakiye: eksideyse o kadar borcu var. Aylıkçıda bakiye
 * yanıltıcı (öğün ücreti düşülmüyor); ölçü taksit planı — yemekhane
 * ekranındaki rozetle aynı.
 */
function OdemeDurumu({
  ogrenci,
  taksit,
}: {
  ogrenci: SeciliOgrenci
  taksit: TaksitBilgisi | undefined
}) {
  if (ogrenci.abone_tipi === 'aylik') {
    const plan = !!taksit && taksit.yillik_toplam > 0
    return (
      <div
        className={`mt-2 rounded-md border px-3 py-2.5 text-sm ${
          plan && taksit.eksik > 0
            ? 'border-red-200 bg-red-50'
            : plan
              ? 'border-emerald-200 bg-emerald-50'
              : 'border-amber-200 bg-amber-50'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-800">Aylıkçı · taksit durumu</span>
          <TaksitRozeti taksit={taksit} />
        </div>
        {plan && (
          <p className="mt-1.5 text-slate-700 tabular-nums">
            Vadesi gelen <strong>{para(taksit.vadesi_gelen)}</strong> · ödenen{' '}
            <strong>{para(taksit.odenen)}</strong>
            {taksit.eksik > 0 ? (
              <>
                {' '}
                · <span className="font-bold text-red-700">eksik {para(taksit.eksik)}</span>
              </>
            ) : null}
            <span className="text-slate-500"> · yıllık toplam {para(taksit.yillik_toplam)}</span>
          </p>
        )}
        {plan && taksit.son_vade && (
          <p className="mt-0.5 text-xs text-slate-500">
            Son vadesi gelen taksit: {tarihBicim(taksit.son_vade)}
          </p>
        )}
      </div>
    )
  }

  const borc = ogrenci.kalan < 0
  return (
    <div
      className={`mt-2 flex flex-wrap items-baseline gap-x-2 rounded-md border px-3 py-2.5 text-sm ${
        borc ? 'border-red-200 bg-red-50' : 'border-emerald-200 bg-emerald-50'
      }`}
    >
      <span className="font-semibold text-slate-800">Günlükçü ·</span>
      {borc ? (
        <span className="font-bold text-red-700 tabular-nums">
          Güncel borç {para(Math.abs(ogrenci.kalan))}
        </span>
      ) : (
        <span className="font-bold text-emerald-700 tabular-nums">
          Borcu yok · bakiye {para(ogrenci.kalan)}
        </span>
      )}
    </div>
  )
}
