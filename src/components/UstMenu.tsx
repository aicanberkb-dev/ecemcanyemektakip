'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import { OkulSecici } from '@/components/OkulSecici'
import type { Okul } from '@/lib/types'

const BAGLANTILAR = [
  { yol: '/pos', ad: 'Yemekhane' },
  { yol: '/toplu', ad: 'Toplu Giriş' },
  { yol: '/dashboard', ad: 'Özet' },
  { yol: '/students', ad: 'Öğrenciler' },
  { yol: '/payments/new', ad: 'Tahsilat' },
  { yol: '/payments/ekstre', ad: 'Ekstre Aktar' },
  { yol: '/reports', ad: 'Raporlar' },
  { yol: '/admin/settings', ad: 'Ayarlar' },
]

/** Genel modun menüsü: okula bağlı olmayan yönetim ekranları. */
const GENEL_BAGLANTILAR = [
  { yol: '/menu', ad: 'Yemek Listesi' },
  { yol: '/maliyet', ad: 'Maliyet' },
  { yol: '/finans', ad: 'Finans' },
  { yol: '/yedek', ad: 'Yedek' },
]

const FINANS_ALT = [
  { yol: '/finans', ad: 'Senetler' },
  { yol: '/finans/alacaklar', ad: 'Alacaklar' },
  { yol: '/finans/tahsil-edilmemis', ad: 'Tahsil Edilmemiş' },
  { yol: '/finans/maaslar', ad: 'Maaşlar' },
  { yol: '/finans/arti-eksi', ad: 'Artı / Eksi' },
  { yol: '/finans/cumhuriyet', ad: 'Cumhuriyet' },
  { yol: '/finans/zafer-kart', ad: 'Zafer Abi Kart' },
  { yol: '/finans/defter', ad: 'Tedarikçi Girdi-Çıktı' },
  { yol: '/finans/ciro', ad: 'Günlük Ciro' },
  { yol: '/finans/gider', ad: 'Ekrem Günlük Masraf' },
  { yol: '/finans/kart', ad: 'Kart Harcamaları' },
  { yol: '/finans/para-akisi', ad: 'Para Akışı' },
  { yol: '/finans/kiralar', ad: 'Kiralar' },
  { yol: '/finans/odeme-plani', ad: 'Ödeme Takvimi' },
]

const MALIYET_ALT = [
  { yol: '/maliyet', ad: 'Malzemeler' },
  { yol: '/maliyet/receteler', ad: 'Reçeteler' },
  { yol: '/maliyet/yerler', ad: 'Hizmet Yerleri' },
  { yol: '/maliyet/giderler', ad: 'Genel Giderler' },
  { yol: '/maliyet/kar-zarar', ad: 'Kâr / Zarar' },
]

const RAPOR_ALT = [
  { yol: '/reports', ad: 'Gelen–Giden–Tahsil' },
  { yol: '/reports/borclu', ad: 'Borçlu Öğrenciler' },
  { yol: '/reports/gun-sonu', ad: 'Gün Sonu' },
  { yol: '/reports/kayitsiz', ad: 'Kayıtsız Öğrenciler' },
  { yol: '/reports/nakit', ad: 'Nakit' },
  { yol: '/reports/kasa', ad: 'Okul Kasa Takibi' },
  { yol: '/reports/devam', ad: 'Devam Çizelgesi' },
  { yol: '/reports/yoklama', ad: '1. Sınıf Yoklama' },
  { yol: '/reports/yemek', ad: 'Yemek Katılımı' },
  { yol: '/reports/tahsilat', ad: 'Tahsilat Geçmişi' },
  { yol: '/reports/taksit', ad: 'Taksit Takibi' },
  { yol: '/reports/mesaj', ad: 'Veli Mesajları' },
  { yol: '/reports/iadeler', ad: 'İadeler' },
  { yol: '/reports/fatura', ad: 'Fatura İstenenler' },
]

const AYAR_ALT = [
  { yol: '/admin/settings', ad: 'Ücretler & Taksit Planı' },
  { yol: '/admin/users', ad: 'Kullanıcılar' },
  { yol: '/admin/audit-log', ad: 'İşlem Geçmişi' },
]

export function UstMenu({
  kullanici,
  okullar,
  aktifOkulId,
  genel,
  kisitli = false,
}: {
  kullanici: string
  okullar: Okul[]
  aktifOkulId: string
  /** Genel mod: okul ekranları yerine yönetim ekranları gösterilir */
  genel: boolean
  /** Tek okula bağlı kullanıcı: Ayarlar, Finans, Maliyet ve Yedek kapalı */
  kisitli?: boolean
}) {
  const yol = usePathname()
  const [acikMenu, setAcikMenu] = useState(false)

  const aktifMi = (hedef: string) =>
    hedef === '/reports'
      ? yol.startsWith('/reports')
      : hedef === '/admin/settings'
        ? yol.startsWith('/admin')
        : yol === hedef || yol.startsWith(`${hedef}/`)

  // Okula bağlı kullanıcıda Ayarlar hiç görünmez; Genel'de yalnız yemek
  // listesi kalır (finans ve maliyet ona kapalı)
  const menu = genel
    ? kisitli
      ? GENEL_BAGLANTILAR.filter((b) => b.yol === '/menu')
      : GENEL_BAGLANTILAR
    : kisitli
      ? BAGLANTILAR.filter((b) => b.yol !== '/admin/settings')
      : BAGLANTILAR

  const altMenu = yol.startsWith('/reports')
    ? RAPOR_ALT
    : kisitli
      ? null
      : yol.startsWith('/admin')
        ? AYAR_ALT
        : yol.startsWith('/maliyet')
          ? MALIYET_ALT
          : yol.startsWith('/finans')
            ? FINANS_ALT
            : null

  return (
    // relative z-10: geniş ekrandaki sabit yan şeritler menünün altında kalsın
    <header className="yazdirma-gizle relative z-10 border-b border-cizgi bg-white">
      {/* Renkler okulun temasından (globals.css, [data-tema]) */}
      <div className="ust-bar">
      {/* Telefonda aralıklar dar: logo, okul düğmesi ve ☰ tek satıra sığsın */}
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-3 py-2.5 sm:gap-6 sm:px-4">
        <Link
          href={genel ? '/menu' : '/pos'}
          aria-label="Yemek Takip"
          className="ust-marka flex shrink-0 items-center gap-2.5 text-lg font-bold tracking-tight"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- vektör logo */}
          <img src="/logo/logo-kirmizi-beyaz.svg" alt="" className="h-9 w-auto" />
          {/* Telefonda yalnız logo; yazı ☰ düğmesini ekran dışına itiyordu */}
          <span className="hidden sm:inline">Yemek Takip</span>
        </Link>

        <OkulSecici okullar={okullar} aktifId={aktifOkulId} />

        <nav className="hidden flex-1 items-center gap-1 md:flex">
          {menu.map((b) => (
            <Link
              key={b.yol}
              href={b.yol}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                aktifMi(b.yol) ? 'ust-link-aktif' : 'ust-link'
              }`}
            >
              {b.ad}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3 md:ml-0">
          <span className="ust-kisi hidden text-sm sm:inline">{kullanici}</span>
          {/* Telefonda Çıkış üst satıra sığmıyor; ☰ menüsünün en altında */}
          <form action="/auth/cikis" method="post" className="hidden md:block">
            <button className="btn-ikincil ust-cikis !px-3 !py-1.5 text-xs">Çıkış</button>
          </form>
          <button
            type="button"
            onClick={() => setAcikMenu((a) => !a)}
            className="btn-ikincil shrink-0 !px-3 !py-1.5 md:hidden"
            aria-label="Menü"
            aria-expanded={acikMenu}
          >
            ☰
          </button>
        </div>
      </div>
      </div>

      {acikMenu && (
        <nav className="flex flex-col border-t border-cizgi px-4 py-2 md:hidden">
          {(genel
            ? kisitli
              ? menu
              : [...GENEL_BAGLANTILAR, ...MALIYET_ALT.slice(1), ...FINANS_ALT.slice(1)]
            : kisitli
              ? [...menu, ...RAPOR_ALT.slice(1)]
              : [...BAGLANTILAR, ...RAPOR_ALT.slice(1), ...AYAR_ALT.slice(1)]
          ).map((b) => (
            <Link
              key={b.yol}
              href={b.yol}
              onClick={() => setAcikMenu(false)}
              className="rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              {b.ad}
            </Link>
          ))}
          <form action="/auth/cikis" method="post" className="mt-1 border-t border-cizgi pt-1">
            <button className="w-full rounded-md px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50">
              Çıkış
            </button>
          </form>
        </nav>
      )}

      {altMenu && (
        <div className="border-t border-cizgi bg-slate-50">
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2">
            {altMenu.map((b) => (
              <Link
                key={b.yol}
                href={b.yol}
                className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition ${
                  yol === b.yol
                    ? 'bg-white text-vurgu shadow-sm'
                    : 'text-slate-600 hover:bg-white'
                }`}
              >
                {b.ad}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}
