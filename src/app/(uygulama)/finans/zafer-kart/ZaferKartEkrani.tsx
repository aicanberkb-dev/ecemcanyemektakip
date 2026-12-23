'use client'

import { ArtiEksiEkrani, type ArtiEksiSatiri } from '../arti-eksi/ArtiEksiEkrani'
import { zaferKartKaydet, zaferKartSil } from '../actions'

/**
 * Zafer Abi Kart defteri ekranı.
 *
 * Artı/Eksi ile birebir aynı ekran; değişen yalnız yazdığı tablo. Ekranı
 * kopyalamak yerine eylemler parametre geçiliyor, üç defter tek yerden
 * bakılıyor.
 */
export function ZaferKartEkrani({ satirlar }: { satirlar: ArtiEksiSatiri[] }) {
  return (
    <ArtiEksiEkrani
      satirlar={satirlar}
      islemler={{ kaydet: zaferKartKaydet, sil: zaferKartSil }}
    />
  )
}
