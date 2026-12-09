/**
 * Titik koordinat satuan pendidikan Kecamatan Purwodadi, Kabupaten Grobogan.
 *
 * Sumber data: kolom "Link Titik Lokasi Sekolahan" (kolom N) dan alamat sekolah
 * (kolom H) pada spreadsheet direktori sekolah.
 *
 * Setiap entri menyimpan `sourceUrl` yaitu isi kolom N saat tabel ini dibuat.
 * Saat halaman peta dimuat, tautan kolom N yang sedang aktif dibandingkan dengan
 * `sourceUrl`. Jika masih sama, koordinat statis dipakai (tanpa jaringan). Jika
 * berbeda (admin mengganti tautan), koordinat baru diselesaikan lewat
 * /api/resolve-map sehingga titik peta otomatis mengikuti tautan terbaru.
 *
 * Spreadsheet TIDAK diubah sama sekali — data hanya dibaca.
 *
 * precision:
 *  - 'exact'   : titik koordinat berasal dari tautan/pin sekolah di Google Maps
 *  - 'village' : perkiraan di tengah desa/kelurahan (sekolah belum punya pin)
 *  - 'district': perkiraan di pusat Kecamatan Purwodadi
 *
 * Dibuat otomatis oleh skrip normalisasi koordinat.
 */

export type CoordinatePrecision = 'exact' | 'village' | 'district';

export interface SchoolMapPoint {
  lat: number;
  lng: number;
  precision: CoordinatePrecision;
  /** Isi kolom N (link lokasi) saat tabel ini disusun; dipakai mendeteksi perubahan. */
  sourceUrl?: string;
}

/** Titik pusat Kecamatan Purwodadi, Kabupaten Grobogan. */
export const PURWODADI_CENTER = { lat: -7.0878, lng: 110.9151 };

/** Kunci: nama sekolah yang dinormalisasi (huruf kecil, tanpa spasi/tanda baca). */
export const SCHOOL_MAP_POINTS: Record<string, SchoolMapPoint> = {
  'sditalfirdaus': { lat: -7.0908627, lng: 110.9108294, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/2cYHoqSTe6Mu1No3A?g_st=aw' },
  'sdn1nglobar': { lat: -7.1040617, lng: 110.971628, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/86SnxW8ZgF6RrwEW7' },
  'tkdharmawanitagenuksuranii': { lat: -7.109706, lng: 110.885502, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/qNDzxtoqA8KcuFvN8?g_st=ac' },
  'tkdharmawanitagenuksuranl': { lat: -7.110003, lng: 110.889908, precision: 'exact', sourceUrl: 'https://maps.google.com/?q=-7.110003,110.889908' },
  'tkcandisarii': { lat: -7.1063081, lng: 110.8655889, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/zoYMujNrk1fAJ2FR8?g_st=aw' },
  'tkmasyitoh3': { lat: -7.079445, lng: 110.9065867, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/gTt9R8qwgjoBewCM9' },
  'tkdharmawanitangrajiiii': { lat: -7.108468, lng: 110.936993, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/hg4qNfzj4L8EhWPD7' },
  'tkdharmawanitakaranganyarl': { lat: -7.0927027, lng: 110.9328456, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/ziHUGoQmrGDqCrKF7' },
  'tkdharmawanita1kedungrejo': { lat: -7.1012888, lng: 110.9417222, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/zS7fhse5fAj1wRXZ8?g_st=aw' },
  'tkguppi': { lat: -7.081796, lng: 110.896804, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1fIJD1Qh3lZlyCeeeYWWORESfEaGDyO3J/view?usp=drive_link' },
  'rumahhomey': { lat: -7.0970327, lng: 110.9160351, precision: 'exact', sourceUrl: 'https://share.google/y7tS6ifVm0KFbfTBP' },
  'tkitfastabiq': { lat: -7.0835114, lng: 110.8926325, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/JPVYCRvm5dj9b4dk9?g_st=aw' },
  'sdn2candisari': { lat: -7.1062429, lng: 110.8651859, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/LFfaAs9ybR3Txyiw5?g_st=aw' },
  'tkdarulmuttaqin': { lat: -7.099878, lng: 110.9079783, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/nx2qSVtKBFq9yUaN7?g_st=ac' },
  'tkkristenpurwodadi': { lat: -7.0846973, lng: 110.9192262, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/19Hef5AxHSbAAdT29' },
  'tkwarukaranganyar1': { lat: -7.143915, lng: 110.986761, precision: 'exact', sourceUrl: 'https://goo.gl/maps/V5YfZ3m4h3NNGEqZ7' },
  'tkdharmawanita1cingkrong': { lat: -7.0903132, lng: 110.8654362, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/ZGYReEtjx7KS4W458?g_st=aw' },
  'tkdharmawanita2ngraji': { lat: -7.1143421, lng: 110.9352314, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/itZZjg9rpi5x5cvA8' },
  'tkngembak2': { lat: -7.0956462, lng: 110.8892168, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/jZ3Ndq2aLyCbgE6w5?g_st=ac' },
  'tkdharmawanitainambuhan': { lat: -7.117495, lng: 110.97, precision: 'exact', sourceUrl: 'https://www.google.com/maps?q=VXMC%2B228%20Nambuhan%2C%20Kabupaten%20Grobogan%2C%20Jawa%20Tengah' },
  'tkkartikalll42': { lat: -7.0799825, lng: 110.9143247, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/iGuNs2qQKDr7ETiKA?g_st=ac' },
  'tkamala': { lat: -7.1184951, lng: 110.9609444, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/1TpMo2wGsjnyeTba6' },
  'tkdharmawanita1kalongan': { lat: -7.1123815, lng: 110.9167404, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/SKTiw3upKNtPGZ867?g_st=aw' },
  'sdn4kuripan': { lat: -7.0816566, lng: 110.8980228, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/T18oMM5QtsMvqZdeA?g_st=aw' },
  'tkanakbintang': { lat: -7.0958654, lng: 110.9122054, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/SRoPhGXxBaoLeU7u9' },
  'tkitislamiccentre': { lat: -7.0817168, lng: 110.9028666, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/aWHrFVDR9BuudaZb9' },
  'kbislamastamitra': { lat: -7.0903067, lng: 110.908665, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1L-wD2po68fQx9tZQ6fZAZQ_rllDxM_oz' },
  'kbanakbintang': { lat: -7.08467, lng: 110.913537, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1yfZCnaSRTOW3TRb929QeRe6n0nq5jMDP/view?usp=drivesdk' },
  'kbbangunnusantara': { lat: -7.129223, lng: 110.955524, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1pUL9WqaqByC14V8NX9tFku4tkxI-4joI/view?usp=drivesdk' },
  'kbamala': { lat: -7.119433, lng: 110.964848, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/15QJmOIRSy4VMpgiIr6pZI9VMw91O6tRM/view?usp=drivesdk' },
  'kbislamterpadukepomponghati': { lat: -7.080837, lng: 110.8965, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/17F1XVj3-LA89Te4ffPfckKP7jxAJrFA2/view?usp=sharing' },
  'kbyaabunayya': { lat: -7.1077538, lng: 110.9138268, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1lIXLL8JKGJlzGtLQ1WRELfa7TbMmlC9J' },
  'kbsinarhati': { lat: -7.0743527, lng: 110.8686904, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/AVZJ1KTbZthRZ6EP7?g_st=ic' },
  'kbalikhlaspurwodadi': { lat: -7.0919841, lng: 110.8907329, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1hAVcZk5DSpAU67JFOKSeFnF7q68Dr0S6/view?usp=drive_link' },
  'sdn16purwodadi': { lat: -7.1002385, lng: 110.9106431, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/o1c6sVBmwCyQXYxm8' },
  'tpamutiarabunda': { lat: -7.0916906, lng: 110.9171584, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1TaxUCh_EsQ3OfgZvqPNwjFevzB59dHNM/view?usp=drive_link' },
  'kbaisyiyah2': { lat: -7.0944984, lng: 110.9158133, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1C72ZWvB2XZJWdLP_buSJCtAcvABjAWOO/view?usp=drivesdk' },
  'kbislamterpadualfirdaus': { lat: -7.0908822, lng: 110.9108274, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1I8b9UpDKbXU1FiQfeYSqbFTT-DAVLwb5?usp=drive_link' },
  'kbamala2': { lat: -7.0995054, lng: 110.9173782, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1tOS0AbzB8SCOgnMX6M-BXuYaTeLnmO6s/view?usp=drivesdk' },
  'kbbeningembun': { lat: -7.0953039, lng: 110.9431272, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1IOpJ8HuDoskBkygt_aefZSrt3OOZPF2F/view?usp=drivesdk' },
  'kbbuahhatipurwodadi': { lat: -7.0639741, lng: 110.8764569, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1ZxPoWf-3T5CH8UdaKDyunyhl6Os7IhK_/view?usp=drivesdk' },
  'kbaisyiyah3purwodadi': { lat: -7.0779148, lng: 110.8868259, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1xVrYPyCyqf_GvmUaOclDpy-rEHNw_89I/view?usp=drivesdk' },
  'kbtunasmelati': { lat: -7.112471, lng: 110.908503, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1uDqNOox2K5VjxdXm5Of2ZE31FXGeTUof/view?usp=drivesdk' },
  'kbalakbar': { lat: -7.086279, lng: 110.913099, precision: 'village', sourceUrl: 'https://drive.google.com/drive/folders/1ar5Ojf1ER2OJYSo-D_IQkCFE6ZHE0WEN?usp=drive_link' },
  'tpatamanpelangi': { lat: -7.0933349, lng: 110.9184444, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1ygAsHUFKV8JbAToW2goelBYkGO8zW5RM/view?usp=drivesdk' },
  'sdn3kedungrejo': { lat: -7.0968278, lng: 110.9421681, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/wK1tq5VXVP8snM2r5?g_st=aw' },
  'kbmutiarabangsa': { lat: -7.0917422, lng: 110.9171185, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1TaxUCh_EsQ3OfgZvqPNwjFevzB59dHNM/view?usp=drive_link' },
  'kbanggrek': { lat: -7.143559, lng: 110.986474, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1IM9gICDXERQ_iEXiZLGArSyfboT7IdYH/view?usp=drivesdk' },
  'kbrumahhomey': { lat: -7.0970327, lng: 110.9160351, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1lgvXflTvo5OUgUQhL0bRdFIA-Eo5oJ3V?usp=sharing' },
  'kbcerdasceria': { lat: -7.109763, lng: 110.916283, precision: 'village', sourceUrl: 'https://drive.google.com/folderview?id=1-IwVb775ns5FDQ3qi8ltb-0Ae9lV4S6p' },
  'tpaalakbar': { lat: -7.085815, lng: 110.914312, precision: 'village', sourceUrl: 'https://drive.google.com/drive/folders/1ar5Ojf1ER2OJYSo-D_IQkCFE6ZHE0WEN?usp=drive_link' },
  'kbsinarbangsa': { lat: -7.0967352, lng: 110.912756, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1ADMUiBCQmLIwNQ2c_NI2zDx_O_m1GgUq/view?usp=drivesdk' },
  'kbdarulmuttaqin': { lat: -7.11145, lng: 110.907323, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/14P9fEeeJgNo2DiulfAmejoQ8wHP1Ak0C/view?usp=drivesdk' },
  'kbamanah': { lat: -7.105705, lng: 110.864932, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/11oH8Ty4T4yx-F7x3QIKuXboPbi5YAwmB/view?usp=sharing' },
  'kbbintangceria': { lat: -7.1133232, lng: 110.9360114, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1Og13XN6g8gxr-vsGo7M3bqsymQPay241' },
  'kbwonderkidz': { lat: -7.0877701, lng: 110.9163997, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1z0wWOiK1aj2_fWQaVlLxHr1fOA4KLa26/view?usp=drivesdk' },
  'sdn2ngraji': { lat: -7.1149304, lng: 110.9288498, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/NxbsrGhyxGTrxBKm8?g_st=aw' },
  'kbalmufidah': { lat: -7.090516, lng: 110.864767, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1QWv9MXSuSxIG7tf4qmuFtjzv36_EFc9j/view?usp=sharing' },
  'kbitislamiccentre': { lat: -7.0817168, lng: 110.9028666, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1V5wLPECazYXBY1qGyt1m4EsjwGbGxygg/view?usp=drivesdk' },
  'kbtunasharapanbangsa': { lat: -7.107787, lng: 110.9273879, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1ugW51aN1KGeRgIntzuUIGy4eQm13sWTY?usp=sharing' },
  'kbrutabadaffa': { lat: -7.0807919, lng: 110.9050201, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/14B9rwJ8FqkgEt081--J0rBND4wNIIIde' },
  'tpaaisyiyahpurwodadi': { lat: -7.0818318, lng: 110.9157969, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1duv3GkKxzFLe1Hdnskb1ZW-050SBEeMm/view?usp=drivesdk' },
  'pospauddelima': { lat: -7.1172635, lng: 110.9686992, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/15AoEH2tQjndUCg_vb8j8G4D_Glv2xPHG?usp=sharing' },
  'kbkuncupmelati': { lat: -7.109777, lng: 110.887014, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/13mVM__wrs5wOrTKUPXPensepKYUlD-1r/view?usp=drivesdk' },
  'kbaisyiyahipurwodadi': { lat: -7.086371, lng: 110.914582, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1EI2PZjikiRelhsGmZV-FB9WyhmXpXdwd/view?usp=drive_link' },
  'kbitnurulquran': { lat: -7.0821467, lng: 110.8874367, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1pKdlQj6GSLQfZN5Aa2azpwngBCo62YL7?usp=sharing' },
  'kbislamterpadualazhar': { lat: -7.109777, lng: 110.888227, precision: 'village', sourceUrl: 'https://drive.google.com/drive/my-drive' },
  'sdn7kuripan': { lat: -7.0812495, lng: 110.8981206, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/wZmkewmHm4kWikoNA?g_st=aw' },
  'paudskbgrobogan': { lat: -7.1067659, lng: 110.9088707, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1NNOHed6AX6SArQyV7Un4vH3zyUQxUUV1' },
  'paudtpqrahmania': { lat: -7.081208, lng: 110.896871, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1K4uxBsfPe-aVpToKmpWsBGi_5OqiWiQ5/view?usp=drivesdk' },
  'pospaudbelia': { lat: -7.0971344, lng: 110.8850792, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1VsZ0Brp--KwG95XN99JyDlCx35QhhuHg/view?usp=drivesdk' },
  'kbsekarmelati': { lat: -7.0939327, lng: 110.9343793, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/15BJsEC1Aqd6IV1DyhO72CYV9gAPcFEqi' },
  'kbtunasmutiara': { lat: -7.104023, lng: 110.9701, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1aGP3ZvTLxOBHfoVqqVw8s2Vfjj9S9Ra9/view?usp=sharing' },
  'pospaudcahayabundapulorejo': { lat: -7.0581914, lng: 110.8640698, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/16hvqxP64TbQk0aUJ9khmrqZLrlPbA8Ln/view?usp=drive_link' },
  'kbitfastabiq': { lat: -7.0835114, lng: 110.8926325, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1I52Uymc88VDk9iAT2TlGVNTH2-0OIsuA/view?usp=drive_link' },
  'sdn2nambuhan': { lat: -7.1184731, lng: 110.9716418, precision: 'exact', sourceUrl: 'https://www.google.com/maps/place/7%C2%B007\'06.5%22S+110%C2%B058\'17.9%22E/@-7.1184731,110.9690669,17z/data=!3m1!4b1!4m4!3m3!8m2!3d-7.1184731!4d110.9716418?hl=en&entry=ttu&g_ep=EgoyMDI2MDkwOS4wIKXMDSoASAFQAw%3D%3D' },
  'sdn1purwodadi': { lat: -7.0798212, lng: 110.9183108, precision: 'exact', sourceUrl: 'https://share.google/ja5M4z6icNniy7cJ8' },
  'sdn1ngembak': { lat: -7.0967289, lng: 110.8847483, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/3iqvEmhF18i4MFtHA8' },
  'sdn2putat': { lat: -7.0679198, lng: 110.883109, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/WEBwjdgZY4V5A1Aw8' },
  'sdn3putat': { lat: -7.0530409, lng: 110.8665045, precision: 'exact' },
  'sdn2cingkrong': { lat: -7.081975, lng: 110.8681954, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/ZvB2Z72eAde9a1nG6' },
  'sdn2kandangan': { lat: -7.119906, lng: 110.954485, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/LkUwoZSDV9hm3CH27' },
  'sdn2genuksuran': { lat: -7.109777, lng: 110.885963, precision: 'exact', sourceUrl: 'https://www.bing.com/maps/directions?ty=0&v=2&sV=1&rtp=%7Epos.-7.109776973724365_110.8859634399414__SDN%25202%2520Genuksuran_&cp=-7.109627%7E110.885895&lvl=16.7&style=r' },
  'sdn1kedungrejo': { lat: -7.0949512, lng: 110.9428155, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/nn3MWbB6ZcPFweQW8?g_st=aw' },
  'sdn2ngembak': { lat: -7.095747, lng: 110.8895291, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/e7YrdX3mEdR6cLTA7' },
  'sdn10purwodadi': { lat: -7.0792736, lng: 110.9162736, precision: 'exact' },
  'sdn3candisari': { lat: -7.1169335, lng: 110.8646703, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/K9pbgkACi7bENaFe9?g_st=aw' },
  'sdn3nglobar': { lat: -7.1081316, lng: 110.9920001, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/yKFkY4xNCzRcUdqG9?g_st=aw' },
  'sdn4nambuhan': { lat: -7.1174715, lng: 110.9690415, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/pieBLcwqz3XomLuBA?g_st=aw' },
  'sdn5purwodadi': { lat: -7.0847978, lng: 110.9136396, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/YwbtrsTQPb7zqATL6?g_st=aw' },
  'sdn11purwodadi': { lat: -7.0810919, lng: 110.9090233, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/PCG2hkcj39oMXsvx5?g_st=iw' },
  'sdn1kandangan': { lat: -7.1156032, lng: 110.9479871, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/yrXtwpd6aap5gYbF9?g_st=aw' },
  'sdn2kedungrejo': { lat: -7.08188, lng: 110.94037, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/qomDkW7TQp2RXMNd8?g_st=ic' },
  'sdn6purwodadi': { lat: -7.0799, lng: 110.918404, precision: 'exact', sourceUrl: 'https://www.google.com/maps/@-7.0799,110.918404,19z?entry=ttu&g_ep=EgoyMDI2MDkwOS4wIKXMDSoASAFQAw%3D%3D' },
  'sdn1ngraji': { lat: -7.1148686, lng: 110.9282613, precision: 'exact' },
  'sdn1danyang': { lat: -7.11066, lng: 110.908312, precision: 'exact', sourceUrl: 'https://www.google.com/maps?q=-7.11066,110.908312' },
  'sditislamiccenter': { lat: -7.0820723, lng: 110.903493, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/GM35UotjjjdMYsUPA' },
  'sdn1karanganyar': { lat: -7.0913202, lng: 110.9304568, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/RfbPpu1wtDEVNuzn9' },
  'sdislamintregalluqmanalhakim': { lat: -7.1078369, lng: 110.9136769, precision: 'exact', sourceUrl: 'https://share.google/wnBU4JDWMM4H3TPaR' },
  'sdn3kandangan': { lat: -7.1194334, lng: 110.9546605, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/Vvf98kpNfE8moouU9?g_st=ic' },
  'sdn2kuripan': { lat: -7.0812495, lng: 110.8981206, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/pbUXvEbKBHzJzZRR8' },
  'sdn3karanganyar': { lat: -7.0930396, lng: 110.9326084, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/DwWjv7dkWYP6fVZ66?g_st=aw' },
  'sdn2pulorejo': { lat: -7.0577789, lng: 110.8624029, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/YfjDqhfBDpT9Y9Uu5' },
  'sdn1nambuhan': { lat: -7.1175278, lng: 110.9668333, precision: 'exact', sourceUrl: 'https://www.google.com/maps?q=7%EF%BF%BD07\'03.1%22S%20110%EF%BF%BD58\'00.6%22E' },
  'sdn4ngembak': { lat: -7.0956188, lng: 110.8888783, precision: 'exact', sourceUrl: 'https://share.google/NL9so5WTMoL2eG1P9' },
  'sdn4cingkrong': { lat: -7.07684, lng: 110.86855, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/gNMEKG3ofFnQkpNQ6' },
  'sdn1warukaranganyar': { lat: -7.1438787, lng: 110.9866846, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/neDTGx9PeGJ27Rj16' },
  'sdn1cingkrong': { lat: -7.0903132, lng: 110.8654362, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/K8iX8CPtHC8ZmiF56' },
  'sdn2nglobar': { lat: -7.1042841, lng: 110.9782684, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/gfgVuE3PdZmGEUiM9?g_st=aw' },
  'sdn2warukaranganyar': { lat: -7.1328867, lng: 110.9858046, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/Ni4z2LQs8pPQ6ud17' },
  'sdn2purwodadi': { lat: -7.0876705, lng: 110.9193978, precision: 'exact' },
  'sdbilingualmuhammadiyah': { lat: -7.0779148, lng: 110.8868259, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/cAnHqmbwRG451RtW9?g_st=ac' },
  'sdn1genuksuran': { lat: -7.1099549, lng: 110.8895292, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/LkqCHQd86LckpNQB8' },
  'sdn6kuripan': { lat: -7.0854749, lng: 110.9070391, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/zm2KB5HvmLBkrcer8' },
  'sdn1candisari': { lat: -7.10631, lng: 110.86478, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/f2tKMsKy4UZ77NvL9?g_st=aw' },
  'sdn12purwodadi': { lat: -7.0967946, lng: 110.9108442, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/NYyAHKcQBdokb1JR7' },
  'sdn2kalongan': { lat: -7.1005741, lng: 110.918131, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/uULVUEcWe3buSCxH7' },
  'sdn2danyang': { lat: -7.1108602, lng: 110.9083903, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/vmsgAMvoP2FC43dw5' },
  'sdn5ngraji': { lat: -7.11241, lng: 110.93567, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/mdnxcL9ReN6L8WXa7' },
  'sdfastabiq': { lat: -7.0835114, lng: 110.8926325, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/bFDCDiyXv16FkoxA8?g_st=awb' },
  'sdn1kalongan': { lat: -7.1133858, lng: 110.9185638, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/j28d57bx89bqyHeY9' },
  'sdn3ngraji': { lat: -7.1149033, lng: 110.9350665, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/vBAzx9VUWa3qF9y59?g_st=iw' },
  'sdn9purwodadi': { lat: -7.0876715, lng: 110.9186384, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/K1SRsQuPbiPe4zTa6?g_st=ac' },
  'sdkristen1purwodadi': { lat: -7.0851696, lng: 110.9163699, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/7giPPrEeanQgxaNz8' },
  'sdn8purwodadi': { lat: -7.0911037, lng: 110.9167058, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1LLsgsYRY1yfjm5P9knJl99V6XbDD9KPh/view?usp=sharing' },
  'sdwonderkidz': { lat: -7.0877701, lng: 110.9163997, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/wPbzm7B2xWdWxr2x9' },
  'sdn3kuripan': { lat: -7.0810777, lng: 110.8867489, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/rkFXdGgzUy6WeijQ9?g_st=iw' },
  'sdn3purwodadi': { lat: -7.0882664, lng: 110.9187288, precision: 'exact', sourceUrl: 'https://www.google.com/maps/place/SDN+3+PURWODADI/@-7.0882664,110.9187288,17z/data=!3m1!4b1!4m6!3m5!1s0x2e70b06eee112233:0x6302c6550db0d552!8m2!3d-7.0882664!4d110.9187288!16s%2Fg%2F11c6q7dqdm!18m1!1e1?entry=ttu&g_ep=EgoyMDI2MDkxMy4wIKXMDSoASAFQAw%3D%3D' },
  'sdn3nambuhan': { lat: -7.1182835, lng: 110.9719868, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/ExTBBgWLZWCz6tAa6?g_st=ac' },
  'tkislamastamitra': { lat: -7.0903067, lng: 110.908665, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/mejjHLVqVTbr2q5S6?g_st=ic' },
  'tkamala2': { lat: -7.0995054, lng: 110.9173782, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/uV3hyds6GxENKEzB6' },
  'tkislamkyaihajiburham': { lat: -7.0794294, lng: 110.9102497, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/T9Cy2M2NMDnH9mTQA' },
  'tkdarulqurannguranganpurwodadiadi': { lat: -7.0822768, lng: 110.895268, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/VYWXVkdQ22bXiqgL8' },
  'sdn4purwodadi': { lat: -7.0786131, lng: 110.9168587, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/AueTigLdGVB22Txo7' },
  'tkdharmawanitadanyang': { lat: -7.1115298, lng: 110.9082892, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/tHtm55XzWtSbQwrH7?g_st=ac' },
  'tkdharmawanitaiikuripan': { lat: -7.085662, lng: 110.907018, precision: 'exact', sourceUrl: 'https://goo.gl/maps/USkCj3221qGURNcs9' },
  'tkdharmawanitapulorejo1': { lat: -7.0584035, lng: 110.8641968, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/PyYCdZEZgPjfnad1A' },
  'tkdharmawanitakaranganyariii': { lat: -7.098571, lng: 110.923988, precision: 'exact', sourceUrl: 'https://maps.google.com/?q=-7.098571,110.923988' },
  'tkdharmawanuta3kuripan': { lat: -7.0810704, lng: 110.8868132, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/AGZZhAoa3uQ9ab179?g_st=ac' },
  'tkperumahanayodya': { lat: -7.0764987, lng: 110.885625, precision: 'exact', sourceUrl: 'https://www.google.com/maps?q=WVFP%2BC73%2C%20Jl.%20Ayodya%20Raya%2C%20Porong%2C%20Kuripan%2C%20Kec.%20Purwodadi%2C%20Kabupaten%20Grobogan%2C%20Jawa%20Tengah%2058112' },
  'tkprimadonabangsa': { lat: -7.0917702, lng: 110.9170927, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/Dr1aVa62nfovn8RCA?g_st=iw' },
  'tknglobar2': { lat: -7.1084923, lng: 110.9923431, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/K65cYy9JV9kSTZTD6?g_st=aw' },
  'tkkemalabhayangkari38purwodadi': { lat: -7.0801215, lng: 110.9193558, precision: 'exact', sourceUrl: 'https://www.google.com/maps/place/TK+Kemala+Bhayangkari+38/data=!4m7!3m6!1s0x2e70b0647cc35421:0x2dd3b5568c320265!8m2!3d-7.0801215!4d110.9193558!16s%2Fg%2F11g7zg6s6p!19sChIJIVTDfGSwcC4RZQIyjFa10y0?authuser=0&hl=id&g_ep=EgoyMDI2MDkxNC4wIJJjKgBIAVAD&rclk=1' },
  'sdn4ngraji': { lat: -7.1108303, lng: 110.929187, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/qRdiWDFRsWjEcYuG8' },
  'tkmasithoh2': { lat: -7.0825337, lng: 110.9088134, precision: 'exact', sourceUrl: 'https://share.google/R9m5uwd3F4Uo0VVXc' },
  'tktrisulaperwarii': { lat: -7.0847254, lng: 110.9161745, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/foutfsrqYGBJK7hv6?g_st=aw' },
  'tktunassimpang': { lat: -7.0987205, lng: 110.9118069, precision: 'exact', sourceUrl: 'https://www.bing.com/ck/a?!&&p=f855b405a2f8c52f4bd43ffc9c341c52d1a1958df878c1e158a80f17c710ed61JmltdHM9MTc4OTUxNjgwMA&ptn=3&ver=2&hsh=4&fclid=3d6c7e2c-f0a4-6b61-19c1-68c7f1736a3f&u=a1L21hcHM_Jm1lcGk9NTd-fkVtYmVkZGVkfkxhcmdlTWFwTGluayZ0eT0xOCZxPS03JTJDMDk4NyUyQyUyMDExMCUyQzkxMTgmcHBvaXM9LTcuMDk4NjcyODY2ODIxMjg5XzExMC45MTE4MjcwODc0MDIzNF8tNyUyQzA5ODclMkMlMjAxMTAlMkM5MTE4X34mY3A9LTcuMDk4NjczfjExMC45MTE4Mjcmdj0yJnNWPTEmRk9STT1NSVJF' },
  'tkislamterpadukepomponghati': { lat: -7.0858753, lng: 110.891782, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/6CpcZ5zaqDvvYwet7?g_st=aw' },
  'tkywkapurwodadi': { lat: -7.0846746, lng: 110.9143133, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/3vyvviTLAb24mq2o6?g_st=ic' },
  'tkdharmawanitaikuripan': { lat: -7.080243, lng: 110.899475, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/8FXsDiywnAbN7oEMA?g_st=ic' },
  'nurulfauziyah': { lat: -7.0886114, lng: 110.9156498, precision: 'exact', sourceUrl: 'https://share.google/xtQXsuZROVLN6Z8tr' },
  'tkdharmawanitaputatii': { lat: -7.0530409, lng: 110.8665045, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/MPDjwtfJhSyMbEuk8?g_st=ic' },
  'tkdharmawanitakandanganii': { lat: -7.115495, lng: 110.949125, precision: 'exact', sourceUrl: 'https://www.google.com/maps?q=VWMX%2BRMR%20Kandangan%2C%20Kabupaten%20Grobogan%2C%20Jawa%20Tengah' },
  'tkhidayatulislam': { lat: -7.0883369, lng: 110.9105581, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/XJdVRndiHZqASRty7?g_st=aw' },
  'sdn1putat': { lat: -7.06259, lng: 110.87633, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/4r143cEo2LM3FsQ8A?g_st=ic' },
  'tkaisyiyahbustanulathfal2purwodadi': { lat: -7.0932567, lng: 110.9162263, precision: 'exact', sourceUrl: 'https://share.google/TvDLGsHoy8EoQFvFP' },
  'tkdharmawanitalllkalongan': { lat: -7.1173878, lng: 110.9180069, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/xBURRynNj4mRge4y5?g_st=aw' },
  'tkwonderkidz': { lat: -7.0877701, lng: 110.9163997, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/X93pu9LUims2g1iW9?g_st=iw' },
  'tkdharmawanitangrajiiv': { lat: -7.1110072, lng: 110.9288326, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/yHE1K5WmcqDQKDaB8' },
  'tkdharmawanitakandangani': { lat: -7.128372, lng: 110.954193, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/YPjqnoAsS1gMT7J68?g_st=ic' },
  'tkislamintegralyaabunayya': { lat: -7.1077538, lng: 110.9138268, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/DcYGC6yvEN6RhTiBA' },
  'tkaisyiyahbustanulathfal3purwodadi': { lat: -7.0779148, lng: 110.8868259, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/karZGfgPSN4HizK36?g_st=aw' },
  'tkkeluargakudus': { lat: -7.0835957, lng: 110.9176767, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/5vd2qc1nT8G8KDCt6' },
  'tkpulorejoii': { lat: -7.0668374, lng: 110.8608977, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/hLLVwDpT5kprJCkC9' },
  'dharmawanitangrajii': { lat: -7.1148887, lng: 110.9278564, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/LePJ2UifyTvtPGLe9?g_st=ac' },
};

/** Kunci: NPSN sekolah (jika tersedia). */
export const SCHOOL_MAP_POINTS_BY_NPSN: Record<string, SchoolMapPoint> = {
  '20354197': { lat: -7.0908627, lng: 110.9108294, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/2cYHoqSTe6Mu1No3A?g_st=aw' },
  '20314528': { lat: -7.1040617, lng: 110.971628, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/86SnxW8ZgF6RrwEW7' },
  '20361738': { lat: -7.109706, lng: 110.885502, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/qNDzxtoqA8KcuFvN8?g_st=ac' },
  '20361737': { lat: -7.110003, lng: 110.889908, precision: 'exact', sourceUrl: 'https://maps.google.com/?q=-7.110003,110.889908' },
  '20361735': { lat: -7.1063081, lng: 110.8655889, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/zoYMujNrk1fAJ2FR8?g_st=aw' },
  '69912628': { lat: -7.079445, lng: 110.9065867, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/gTt9R8qwgjoBewCM9' },
  '20361749': { lat: -7.108468, lng: 110.936993, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/hg4qNfzj4L8EhWPD7' },
  '20361752': { lat: -7.0927027, lng: 110.9328456, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/ziHUGoQmrGDqCrKF7' },
  '20361755': { lat: -7.1012888, lng: 110.9417222, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/zS7fhse5fAj1wRXZ8?g_st=aw' },
  '69904218': { lat: -7.081796, lng: 110.896804, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1fIJD1Qh3lZlyCeeeYWWORESfEaGDyO3J/view?usp=drive_link' },
  '70033656': { lat: -7.0970327, lng: 110.9160351, precision: 'exact', sourceUrl: 'https://share.google/y7tS6ifVm0KFbfTBP' },
  '69914981': { lat: -7.0835114, lng: 110.8926325, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/JPVYCRvm5dj9b4dk9?g_st=aw' },
  '20314595': { lat: -7.1062429, lng: 110.8651859, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/LFfaAs9ybR3Txyiw5?g_st=aw' },
  '69905304': { lat: -7.099878, lng: 110.9079783, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/nx2qSVtKBFq9yUaN7?g_st=ac' },
  '20361715': { lat: -7.0846973, lng: 110.9192262, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/19Hef5AxHSbAAdT29' },
  '20361763': { lat: -7.143915, lng: 110.986761, precision: 'exact', sourceUrl: 'https://goo.gl/maps/V5YfZ3m4h3NNGEqZ7' },
  '2361731': { lat: -7.0903132, lng: 110.8654362, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/ZGYReEtjx7KS4W458?g_st=aw' },
  '20361748': { lat: -7.1143421, lng: 110.9352314, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/itZZjg9rpi5x5cvA8' },
  '20361734': { lat: -7.0956462, lng: 110.8892168, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/jZ3Ndq2aLyCbgE6w5?g_st=ac' },
  '20361759': { lat: -7.117495, lng: 110.97, precision: 'exact', sourceUrl: 'https://www.google.com/maps?q=VXMC%2B228%20Nambuhan%2C%20Kabupaten%20Grobogan%2C%20Jawa%20Tengah' },
  '20361705': { lat: -7.0799825, lng: 110.9143247, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/iGuNs2qQKDr7ETiKA?g_st=ac' },
  '69912627': { lat: -7.1184951, lng: 110.9609444, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/1TpMo2wGsjnyeTba6' },
  '20361743': { lat: -7.1123815, lng: 110.9167404, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/SKTiw3upKNtPGZ867?g_st=aw' },
  '20313592': { lat: -7.0816566, lng: 110.8980228, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/T18oMM5QtsMvqZdeA?g_st=aw' },
  '20361765': { lat: -7.0958654, lng: 110.9122054, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/SRoPhGXxBaoLeU7u9' },
  '20361724': { lat: -7.0817168, lng: 110.9028666, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/aWHrFVDR9BuudaZb9' },
  '69957206': { lat: -7.0903067, lng: 110.908665, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1L-wD2po68fQx9tZQ6fZAZQ_rllDxM_oz' },
  '69842489': { lat: -7.08467, lng: 110.913537, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1yfZCnaSRTOW3TRb929QeRe6n0nq5jMDP/view?usp=drivesdk' },
  '69842483': { lat: -7.129223, lng: 110.955524, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1pUL9WqaqByC14V8NX9tFku4tkxI-4joI/view?usp=drivesdk' },
  '69842484': { lat: -7.119433, lng: 110.964848, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/15QJmOIRSy4VMpgiIr6pZI9VMw91O6tRM/view?usp=drivesdk' },
  '69901039': { lat: -7.080837, lng: 110.8965, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/17F1XVj3-LA89Te4ffPfckKP7jxAJrFA2/view?usp=sharing' },
  '69842482': { lat: -7.1077538, lng: 110.9138268, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1lIXLL8JKGJlzGtLQ1WRELfa7TbMmlC9J' },
  '69929339': { lat: -7.0743527, lng: 110.8686904, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/AVZJ1KTbZthRZ6EP7?g_st=ic' },
  '69842492': { lat: -7.0919841, lng: 110.8907329, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1hAVcZk5DSpAU67JFOKSeFnF7q68Dr0S6/view?usp=drive_link' },
  '20314578': { lat: -7.1002385, lng: 110.9106431, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/o1c6sVBmwCyQXYxm8' },
  '69979530': { lat: -7.0916906, lng: 110.9171584, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1TaxUCh_EsQ3OfgZvqPNwjFevzB59dHNM/view?usp=drive_link' },
  '69908079': { lat: -7.0944984, lng: 110.9158133, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1C72ZWvB2XZJWdLP_buSJCtAcvABjAWOO/view?usp=drivesdk' },
  '69911527': { lat: -7.0908822, lng: 110.9108274, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1I8b9UpDKbXU1FiQfeYSqbFTT-DAVLwb5?usp=drive_link' },
  '69908386': { lat: -7.0995054, lng: 110.9173782, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1tOS0AbzB8SCOgnMX6M-BXuYaTeLnmO6s/view?usp=drivesdk' },
  '69908393': { lat: -7.0953039, lng: 110.9431272, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1IOpJ8HuDoskBkygt_aefZSrt3OOZPF2F/view?usp=drivesdk' },
  '69919385': { lat: -7.0639741, lng: 110.8764569, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1ZxPoWf-3T5CH8UdaKDyunyhl6Os7IhK_/view?usp=drivesdk' },
  '69914597': { lat: -7.0779148, lng: 110.8868259, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1xVrYPyCyqf_GvmUaOclDpy-rEHNw_89I/view?usp=drivesdk' },
  '69842480': { lat: -7.112471, lng: 110.908503, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1uDqNOox2K5VjxdXm5Of2ZE31FXGeTUof/view?usp=drivesdk' },
  '70034174': { lat: -7.086279, lng: 110.913099, precision: 'village', sourceUrl: 'https://drive.google.com/drive/folders/1ar5Ojf1ER2OJYSo-D_IQkCFE6ZHE0WEN?usp=drive_link' },
  '69842569': { lat: -7.0933349, lng: 110.9184444, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1ygAsHUFKV8JbAToW2goelBYkGO8zW5RM/view?usp=drivesdk' },
  '20313732': { lat: -7.0968278, lng: 110.9421681, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/wK1tq5VXVP8snM2r5?g_st=aw' },
  '69842490': { lat: -7.0917422, lng: 110.9171185, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1TaxUCh_EsQ3OfgZvqPNwjFevzB59dHNM/view?usp=drive_link' },
  '69907996': { lat: -7.143559, lng: 110.986474, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1IM9gICDXERQ_iEXiZLGArSyfboT7IdYH/view?usp=drivesdk' },
  '69930632': { lat: -7.0970327, lng: 110.9160351, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1lgvXflTvo5OUgUQhL0bRdFIA-Eo5oJ3V?usp=sharing' },
  '69842481': { lat: -7.109763, lng: 110.916283, precision: 'village', sourceUrl: 'https://drive.google.com/folderview?id=1-IwVb775ns5FDQ3qi8ltb-0Ae9lV4S6p' },
  'P9999207': { lat: -7.085815, lng: 110.914312, precision: 'village', sourceUrl: 'https://drive.google.com/drive/folders/1ar5Ojf1ER2OJYSo-D_IQkCFE6ZHE0WEN?usp=drive_link' },
  '69842491': { lat: -7.0967352, lng: 110.912756, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1ADMUiBCQmLIwNQ2c_NI2zDx_O_m1GgUq/view?usp=drivesdk' },
  '69842478': { lat: -7.11145, lng: 110.907323, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/14P9fEeeJgNo2DiulfAmejoQ8wHP1Ak0C/view?usp=drivesdk' },
  '69842476': { lat: -7.105705, lng: 110.864932, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/11oH8Ty4T4yx-F7x3QIKuXboPbi5YAwmB/view?usp=sharing' },
  '69906138': { lat: -7.1133232, lng: 110.9360114, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1Og13XN6g8gxr-vsGo7M3bqsymQPay241' },
  '69842485': { lat: -7.0877701, lng: 110.9163997, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1z0wWOiK1aj2_fWQaVlLxHr1fOA4KLa26/view?usp=drivesdk' },
  '20314482': { lat: -7.1149304, lng: 110.9288498, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/NxbsrGhyxGTrxBKm8?g_st=aw' },
  '69908384': { lat: -7.090516, lng: 110.864767, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1QWv9MXSuSxIG7tf4qmuFtjzv36_EFc9j/view?usp=sharing' },
  '69952969': { lat: -7.0817168, lng: 110.9028666, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1V5wLPECazYXBY1qGyt1m4EsjwGbGxygg/view?usp=drivesdk' },
  '69920503': { lat: -7.107787, lng: 110.9273879, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1ugW51aN1KGeRgIntzuUIGy4eQm13sWTY?usp=sharing' },
  '70010517': { lat: -7.0807919, lng: 110.9050201, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/14B9rwJ8FqkgEt081--J0rBND4wNIIIde' },
  '69842570': { lat: -7.0818318, lng: 110.9157969, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1duv3GkKxzFLe1Hdnskb1ZW-050SBEeMm/view?usp=drivesdk' },
  '69957114': { lat: -7.1172635, lng: 110.9686992, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/15AoEH2tQjndUCg_vb8j8G4D_Glv2xPHG?usp=sharing' },
  '69842477': { lat: -7.109777, lng: 110.887014, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/13mVM__wrs5wOrTKUPXPensepKYUlD-1r/view?usp=drivesdk' },
  '69842486': { lat: -7.086371, lng: 110.914582, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1EI2PZjikiRelhsGmZV-FB9WyhmXpXdwd/view?usp=drive_link' },
  '69964693': { lat: -7.0821467, lng: 110.8874367, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1pKdlQj6GSLQfZN5Aa2azpwngBCo62YL7?usp=sharing' },
  '69908383': { lat: -7.109777, lng: 110.888227, precision: 'village', sourceUrl: 'https://drive.google.com/drive/my-drive' },
  '20313958': { lat: -7.0812495, lng: 110.8981206, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/wZmkewmHm4kWikoNA?g_st=aw' },
  'P9954276': { lat: -7.1067659, lng: 110.9088707, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/1NNOHed6AX6SArQyV7Un4vH3zyUQxUUV1' },
  '69908078': { lat: -7.081208, lng: 110.896871, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1K4uxBsfPe-aVpToKmpWsBGi_5OqiWiQ5/view?usp=drivesdk' },
  '69944363': { lat: -7.0971344, lng: 110.8850792, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1VsZ0Brp--KwG95XN99JyDlCx35QhhuHg/view?usp=drivesdk' },
  '69908388': { lat: -7.0939327, lng: 110.9343793, precision: 'exact', sourceUrl: 'https://drive.google.com/drive/folders/15BJsEC1Aqd6IV1DyhO72CYV9gAPcFEqi' },
  '69907991': { lat: -7.104023, lng: 110.9701, precision: 'village', sourceUrl: 'https://drive.google.com/file/d/1aGP3ZvTLxOBHfoVqqVw8s2Vfjj9S9Ra9/view?usp=sharing' },
  '69842494': { lat: -7.0581914, lng: 110.8640698, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/16hvqxP64TbQk0aUJ9khmrqZLrlPbA8Ln/view?usp=drive_link' },
  '69931796': { lat: -7.0835114, lng: 110.8926325, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1I52Uymc88VDk9iAT2TlGVNTH2-0OIsuA/view?usp=drive_link' },
  '20314475': { lat: -7.1184731, lng: 110.9716418, precision: 'exact', sourceUrl: 'https://www.google.com/maps/place/7%C2%B007\'06.5%22S+110%C2%B058\'17.9%22E/@-7.1184731,110.9690669,17z/data=!3m1!4b1!4m4!3m3!8m2!3d-7.1184731!4d110.9716418?hl=en&entry=ttu&g_ep=EgoyMDI2MDkwOS4wIKXMDSoASAFQAw%3D%3D' },
  '20314498': { lat: -7.0798212, lng: 110.9183108, precision: 'exact', sourceUrl: 'https://share.google/ja5M4z6icNniy7cJ8' },
  '20314530': { lat: -7.0967289, lng: 110.8847483, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/3iqvEmhF18i4MFtHA8' },
  '20314452': { lat: -7.0679198, lng: 110.883109, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/WEBwjdgZY4V5A1Aw8' },
  '20313571': { lat: -7.0530409, lng: 110.8665045, precision: 'exact' },
  '20314593': { lat: -7.081975, lng: 110.8681954, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/ZvB2Z72eAde9a1nG6' },
  '20314359': { lat: -7.119906, lng: 110.954485, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/LkUwoZSDV9hm3CH27' },
  '20341039': { lat: -7.109777, lng: 110.885963, precision: 'exact', sourceUrl: 'https://www.bing.com/maps/directions?ty=0&v=2&sV=1&rtp=%7Epos.-7.109776973724365_110.8859634399414__SDN%25202%2520Genuksuran_&cp=-7.109627%7E110.885895&lvl=16.7&style=r' },
  '20314148': { lat: -7.0949512, lng: 110.9428155, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/nn3MWbB6ZcPFweQW8?g_st=aw' },
  '20314486': { lat: -7.095747, lng: 110.8895291, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/e7YrdX3mEdR6cLTA7' },
  '20314584': { lat: -7.0792736, lng: 110.9162736, precision: 'exact' },
  '20313673': { lat: -7.1169335, lng: 110.8646703, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/K9pbgkACi7bENaFe9?g_st=aw' },
  '20313557': { lat: -7.1081316, lng: 110.9920001, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/yKFkY4xNCzRcUdqG9?g_st=aw' },
  '20313598': { lat: -7.1174715, lng: 110.9690415, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/pieBLcwqz3XomLuBA?g_st=aw' },
  '20313940': { lat: -7.0847978, lng: 110.9136396, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/YwbtrsTQPb7zqATL6?g_st=aw' },
  '20314582': { lat: -7.0810919, lng: 110.9090233, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/PCG2hkcj39oMXsvx5?g_st=iw' },
  '20314198': { lat: -7.1156032, lng: 110.9479871, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/yrXtwpd6aap5gYbF9?g_st=aw' },
  '20314377': { lat: -7.08188, lng: 110.94037, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/qomDkW7TQp2RXMNd8?g_st=ic' },
  '20313944': { lat: -7.0799, lng: 110.918404, precision: 'exact', sourceUrl: 'https://www.google.com/maps/@-7.0799,110.918404,19z?entry=ttu&g_ep=EgoyMDI2MDkwOS4wIKXMDSoASAFQAw%3D%3D' },
  '20314543': { lat: -7.1148686, lng: 110.9282613, precision: 'exact' },
  '20314098': { lat: -7.11066, lng: 110.908312, precision: 'exact', sourceUrl: 'https://www.google.com/maps?q=-7.11066,110.908312' },
  '20353828': { lat: -7.0820723, lng: 110.903493, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/GM35UotjjjdMYsUPA' },
  '20337962': { lat: -7.0913202, lng: 110.9304568, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/RfbPpu1wtDEVNuzn9' },
  '20337918': { lat: -7.1078369, lng: 110.9136769, precision: 'exact', sourceUrl: 'https://share.google/wnBU4JDWMM4H3TPaR' },
  '20313625': { lat: -7.1194334, lng: 110.9546605, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/Vvf98kpNfE8moouU9?g_st=ic' },
  '20314364': { lat: -7.0812495, lng: 110.8981206, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/pbUXvEbKBHzJzZRR8' },
  '20313773': { lat: -7.0930396, lng: 110.9326084, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/DwWjv7dkWYP6fVZ66?g_st=aw' },
  '20314455': { lat: -7.0577789, lng: 110.8624029, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/YfjDqhfBDpT9Y9Uu5' },
  '20314536': { lat: -7.1175278, lng: 110.9668333, precision: 'exact', sourceUrl: 'https://www.google.com/maps?q=7%EF%BF%BD07\'03.1%22S%20110%EF%BF%BD58\'00.6%22E' },
  '20313599': { lat: -7.0956188, lng: 110.8888783, precision: 'exact', sourceUrl: 'https://share.google/NL9so5WTMoL2eG1P9' },
  '20313618': { lat: -7.07684, lng: 110.86855, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/gNMEKG3ofFnQkpNQ6' },
  '20314604': { lat: -7.1438787, lng: 110.9866846, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/neDTGx9PeGJ27Rj16' },
  '20314083': { lat: -7.0903132, lng: 110.8654362, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/K8iX8CPtHC8ZmiF56' },
  '20314484': { lat: -7.1042841, lng: 110.9782684, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/gfgVuE3PdZmGEUiM9?g_st=aw' },
  '20313655': { lat: -7.1328867, lng: 110.9858046, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/Ni4z2LQs8pPQ6ud17' },
  '20314453': { lat: -7.0876705, lng: 110.9193978, precision: 'exact' },
  '69769398': { lat: -7.0779148, lng: 110.8868259, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/cAnHqmbwRG451RtW9?g_st=ac' },
  '20314089': { lat: -7.1099549, lng: 110.8895292, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/LkqCHQd86LckpNQB8' },
  '20313930': { lat: -7.0854749, lng: 110.9070391, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/zm2KB5HvmLBkrcer8' },
  '20314070': { lat: -7.10631, lng: 110.86478, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/f2tKMsKy4UZ77NvL9?g_st=aw' },
  '20314581': { lat: -7.0967946, lng: 110.9108442, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/NYyAHKcQBdokb1JR7' },
  '20314360': { lat: -7.1005741, lng: 110.918131, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/uULVUEcWe3buSCxH7' },
  '20314590': { lat: -7.1108602, lng: 110.9083903, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/vmsgAMvoP2FC43dw5' },
  '20313961': { lat: -7.11241, lng: 110.93567, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/mdnxcL9ReN6L8WXa7' },
  '69949010': { lat: -7.0835114, lng: 110.8926325, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/bFDCDiyXv16FkoxA8?g_st=awb' },
  '20314199': { lat: -7.1133858, lng: 110.9185638, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/j28d57bx89bqyHeY9' },
  '20313554': { lat: -7.1149033, lng: 110.9350665, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/vBAzx9VUWa3qF9y59?g_st=iw' },
  '20313954': { lat: -7.0876715, lng: 110.9186384, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/K1SRsQuPbiPe4zTa6?g_st=ac' },
  '20314057': { lat: -7.0851696, lng: 110.9163699, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/7giPPrEeanQgxaNz8' },
  '20313956': { lat: -7.0911037, lng: 110.9167058, precision: 'exact', sourceUrl: 'https://drive.google.com/file/d/1LLsgsYRY1yfjm5P9knJl99V6XbDD9KPh/view?usp=sharing' },
  '69943119': { lat: -7.0877701, lng: 110.9163997, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/wPbzm7B2xWdWxr2x9' },
  '20313737': { lat: -7.0810777, lng: 110.8867489, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/rkFXdGgzUy6WeijQ9?g_st=iw' },
  '20313572': { lat: -7.0882664, lng: 110.9187288, precision: 'exact', sourceUrl: 'https://www.google.com/maps/place/SDN+3+PURWODADI/@-7.0882664,110.9187288,17z/data=!3m1!4b1!4m6!3m5!1s0x2e70b06eee112233:0x6302c6550db0d552!8m2!3d-7.0882664!4d110.9187288!16s%2Fg%2F11c6q7dqdm!18m1!1e1?entry=ttu&g_ep=EgoyMDI2MDkxMy4wIKXMDSoASAFQAw%3D%3D' },
  '20313650': { lat: -7.1182835, lng: 110.9719868, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/ExTBBgWLZWCz6tAa6?g_st=ac' },
  '70036568': { lat: -7.0903067, lng: 110.908665, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/mejjHLVqVTbr2q5S6?g_st=ic' },
  '69981142': { lat: -7.0995054, lng: 110.9173782, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/uV3hyds6GxENKEzB6' },
  '69905586': { lat: -7.0794294, lng: 110.9102497, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/T9Cy2M2NMDnH9mTQA' },
  '70048385': { lat: -7.0822768, lng: 110.895268, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/VYWXVkdQ22bXiqgL8' },
  '20313604': { lat: -7.0786131, lng: 110.9168587, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/AueTigLdGVB22Txo7' },
  '20361739': { lat: -7.1115298, lng: 110.9082892, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/tHtm55XzWtSbQwrH7?g_st=ac' },
  '20361722': { lat: -7.085662, lng: 110.907018, precision: 'exact', sourceUrl: 'https://goo.gl/maps/USkCj3221qGURNcs9' },
  '20361729': { lat: -7.0584035, lng: 110.8641968, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/PyYCdZEZgPjfnad1A' },
  '20341754': { lat: -7.098571, lng: 110.923988, precision: 'exact', sourceUrl: 'https://maps.google.com/?q=-7.098571,110.923988' },
  '20361723': { lat: -7.0810704, lng: 110.8868132, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/AGZZhAoa3uQ9ab179?g_st=ac' },
  '20361726': { lat: -7.0764987, lng: 110.885625, precision: 'exact', sourceUrl: 'https://www.google.com/maps?q=WVFP%2BC73%2C%20Jl.%20Ayodya%20Raya%2C%20Porong%2C%20Kuripan%2C%20Kec.%20Purwodadi%2C%20Kabupaten%20Grobogan%2C%20Jawa%20Tengah%2058112' },
  '20361766': { lat: -7.0917702, lng: 110.9170927, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/Dr1aVa62nfovn8RCA?g_st=iw' },
  '20361762': { lat: -7.1084923, lng: 110.9923431, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/K65cYy9JV9kSTZTD6?g_st=aw' },
  '20361702': { lat: -7.0801215, lng: 110.9193558, precision: 'exact', sourceUrl: 'https://www.google.com/maps/place/TK+Kemala+Bhayangkari+38/data=!4m7!3m6!1s0x2e70b0647cc35421:0x2dd3b5568c320265!8m2!3d-7.0801215!4d110.9193558!16s%2Fg%2F11g7zg6s6p!19sChIJIVTDfGSwcC4RZQIyjFa10y0?authuser=0&hl=id&g_ep=EgoyMDI2MDkxNC4wIJJjKgBIAVAD&rclk=1' },
  '20313600': { lat: -7.1108303, lng: 110.929187, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/qRdiWDFRsWjEcYuG8' },
  '69906150': { lat: -7.0825337, lng: 110.9088134, precision: 'exact', sourceUrl: 'https://share.google/R9m5uwd3F4Uo0VVXc' },
  '20361717': { lat: -7.0847254, lng: 110.9161745, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/foutfsrqYGBJK7hv6?g_st=aw' },
  '20361711': { lat: -7.0987205, lng: 110.9118069, precision: 'exact', sourceUrl: 'https://www.bing.com/ck/a?!&&p=f855b405a2f8c52f4bd43ffc9c341c52d1a1958df878c1e158a80f17c710ed61JmltdHM9MTc4OTUxNjgwMA&ptn=3&ver=2&hsh=4&fclid=3d6c7e2c-f0a4-6b61-19c1-68c7f1736a3f&u=a1L21hcHM_Jm1lcGk9NTd-fkVtYmVkZGVkfkxhcmdlTWFwTGluayZ0eT0xOCZxPS03JTJDMDk4NyUyQyUyMDExMCUyQzkxMTgmcHBvaXM9LTcuMDk4NjcyODY2ODIxMjg5XzExMC45MTE4MjcwODc0MDIzNF8tNyUyQzA5ODclMkMlMjAxMTAlMkM5MTE4X34mY3A9LTcuMDk4NjczfjExMC45MTE4Mjcmdj0yJnNWPTEmRk9STT1NSVJF' },
  '69901038': { lat: -7.0858753, lng: 110.891782, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/6CpcZ5zaqDvvYwet7?g_st=aw' },
  '20361703': { lat: -7.0846746, lng: 110.9143133, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/3vyvviTLAb24mq2o6?g_st=ic' },
  '20361721': { lat: -7.080243, lng: 110.899475, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/8FXsDiywnAbN7oEMA?g_st=ic' },
  '70047512': { lat: -7.0886114, lng: 110.9156498, precision: 'exact', sourceUrl: 'https://share.google/xtQXsuZROVLN6Z8tr' },
  '20361728': { lat: -7.0530409, lng: 110.8665045, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/MPDjwtfJhSyMbEuk8?g_st=ic' },
  '20361758': { lat: -7.115495, lng: 110.949125, precision: 'exact', sourceUrl: 'https://www.google.com/maps?q=VWMX%2BRMR%20Kandangan%2C%20Kabupaten%20Grobogan%2C%20Jawa%20Tengah' },
  '69905588': { lat: -7.0883369, lng: 110.9105581, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/XJdVRndiHZqASRty7?g_st=aw' },
  '20314497': { lat: -7.06259, lng: 110.87633, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/4r143cEo2LM3FsQ8A?g_st=ic' },
  '69911319': { lat: -7.0932567, lng: 110.9162263, precision: 'exact', sourceUrl: 'https://share.google/TvDLGsHoy8EoQFvFP' },
  '20361745': { lat: -7.1173878, lng: 110.9180069, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/xBURRynNj4mRge4y5?g_st=aw' },
  '69842279': { lat: -7.0877701, lng: 110.9163997, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/X93pu9LUims2g1iW9?g_st=iw' },
  '20361750': { lat: -7.1110072, lng: 110.9288326, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/yHE1K5WmcqDQKDaB8' },
  '20361757': { lat: -7.128372, lng: 110.954193, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/YPjqnoAsS1gMT7J68?g_st=ic' },
  '69914599': { lat: -7.1077538, lng: 110.9138268, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/DcYGC6yvEN6RhTiBA' },
  '69912629': { lat: -7.0779148, lng: 110.8868259, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/karZGfgPSN4HizK36?g_st=aw' },
  '20361704': { lat: -7.0835957, lng: 110.9176767, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/5vd2qc1nT8G8KDCt6' },
  '20361730': { lat: -7.0668374, lng: 110.8608977, precision: 'exact', sourceUrl: 'https://maps.app.goo.gl/hLLVwDpT5kprJCkC9' },
};

/** Titik tengah desa/kelurahan, dipakai sebagai cadangan lokasi. */
export const DESA_CENTERS: Record<string, { lat: number; lng: number }> = {
  'candisari': { lat: -7.106308, lng: 110.865589 },
  'cingkrong': { lat: -7.082333, lng: 110.867063 },
  'danyang': { lat: -7.106058, lng: 110.908379 },
  'genuksuran': { lat: -7.109854, lng: 110.887705 },
  'kalongan': { lat: -7.102494, lng: 110.916390 },
  'kandangan': { lat: -7.128372, lng: 110.954193 },
  'kandangankecpurwodadikabgrobogan': { lat: -7.115495, lng: 110.949125 },
  'karanganyar': { lat: -7.095069, lng: 110.930404 },
  'kedungrejo': { lat: -7.098296, lng: 110.942425 },
  'kuripan': { lat: -7.082782, lng: 110.896773 },
  'nambuhan': { lat: -7.117751, lng: 110.966548 },
  'ngembak': { lat: -7.094922, lng: 110.888343 },
  'nglobar': { lat: -7.108492, lng: 110.992343 },
  'ngraji': { lat: -7.111636, lng: 110.932052 },
  'pulorejo': { lat: -7.061144, lng: 110.863055 },
  'purwodadi': { lat: -7.086728, lng: 110.913824 },
  'purwodadii': { lat: -7.094498, lng: 110.915813 },
  'putat': { lat: -7.058508, lng: 110.871481 },
  'warukaranganyar': { lat: -7.143915, lng: 110.986761 },
};

/** Normalisasi nama sekolah menjadi kunci tabel koordinat. */
export function schoolMapKey(name: string): string {
  return (name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Normalisasi nama desa/kelurahan menjadi kunci tabel desa. */
export function desaMapKey(desa: string): string {
  return (desa || '')
    .toLowerCase()
    .replace(/^(desa|kelurahan|kel\.?|dsn\.?|dusun)\s+/g, '')
    .replace(/kecamatan.*$/, '')
    .replace(/kabupaten.*$/, '')
    .replace(/[^a-z]/g, '')
    .trim();
}

/**
 * Tautan kolom N yang sedang aktif untuk satu sekolah, sudah dalam bentuk URL.
 * Dipakai untuk membandingkan dengan `sourceUrl` statis.
 */
export function currentSchoolMapUrl(school: {
  coordinates?: string;
  titikKoordinat?: string;
}): string {
  const raw = (school.coordinates || school.titikKoordinat || '').trim();
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  if (/^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(raw)) {
    return `https://www.google.com/maps?q=${raw.replace(/\s+/g, '')}`;
  }
  return `https://www.google.com/maps?q=${encodeURIComponent(raw)}`;
}

/** Titik koordinat untuk satu sekolah, lengkap dengan tingkat presisinya. */
export function resolveSchoolPoint(school: {
  name: string;
  npsn?: string;
  desa?: string;
  coordinates?: string;
  titikKoordinat?: string;
}): SchoolMapPoint | null {
  const raw = (school.coordinates || school.titikKoordinat || '').trim();
  const numeric = raw.match(/^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/);
  if (numeric) {
    const lat = Number(numeric[1]);
    const lng = Number(numeric[2]);
    if (lat >= -7.3 && lat <= -6.9 && lng >= 110.7 && lng <= 111.2) {
      return { lat, lng, precision: 'exact', sourceUrl: currentSchoolMapUrl(school) };
    }
  }

  const byName = SCHOOL_MAP_POINTS[schoolMapKey(school.name)];
  if (byName) return byName;

  const byNpsn = school.npsn ? SCHOOL_MAP_POINTS_BY_NPSN[String(school.npsn).trim()] : undefined;
  if (byNpsn) return byNpsn;

  const desa = DESA_CENTERS[desaMapKey(school.desa || '')];
  if (desa) return { lat: desa.lat, lng: desa.lng, precision: 'village' };

  return { lat: PURWODADI_CENTER.lat, lng: PURWODADI_CENTER.lng, precision: 'district' };
}
