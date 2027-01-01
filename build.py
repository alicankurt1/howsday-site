#!/usr/bin/env python3
"""Howsday sitesi: metinler burada, şablonlar src/ içinde, çıktı public/ içinde.
Çalıştır: python3 build.py   (bağımlılık yok)"""
import json, pathlib
R = pathlib.Path(__file__).parent
# Ülkesiz adres iPhone'da mağaza uygulamasını, bilgisayarda ABD sayfasını açar; Türkçe sayfa ayrıca istenir.
APP_STORE = {'en': 'https://apps.apple.com/app/howsday/id6848095519',
             'tr': 'https://apps.apple.com/tr/app/howsday/id6848095519?l=tr'}
# Dili Türkçe olan ya da Türkiye'den gelen ziyaretçi doğrudan Türkçe sayfaya gider.
# Site içinden gelen (English'e dokunan) yönlendirilmez; hiçbir şey kaydedilmez.
TO_TR = '''<script>try{if(!document.referrer.startsWith(location.origin+'/')&&(navigator.languages.some(l=>/^tr\\b/i.test(l))||Intl.DateTimeFormat().resolvedOptions().timeZone==='Europe/Istanbul'))location.replace('/tr/'+location.search+location.hash)}catch(e){}</script>
'''
MAIL = '<a href="mailto:support@howsday.app">support@howsday.app</a>'
C = dict(calm='#9ed9c3', exc='#ff9e6b', proud='#ffd36b', grat='#f4a6c8')

def feelings(plus, minus):
    return json.dumps({
        'plus': [dict(name=n, line=l, color=c) for (n, l), c in zip(plus, C.values())],
        'minus': [dict(name=n, line=l, phase=p) for (n, l), p in zip(minus, (.24, .5, .76, 1))],
    }, ensure_ascii=False)

# Kitaplık sözleri: uygulamadaki paketten alınmış bir seçki (kitap başına on iyi, on zor gün sözü).
# Hangisinin görüneceğini site.js tarihe göre seçer; burada yazılan ilk söz yalnız JavaScript kapalıyken kalır.
BOOKS = json.loads((R / 'src' / 'quotes.json').read_text())
def quotes(lang):
    return json.dumps([dict(name=b['name'][lang], plus=[q[lang] for q in b['good']], minus=[q[lang] for q in b['hard']]) for b in BOOKS], ensure_ascii=False)
def book_cards(lang):
    return '\n      '.join(f'<li><div class="tome" data-book="{b["id"]}" aria-hidden="true"><canvas></canvas><div class="volume"><i class="page"></i><i class="leaf"></i><span class="cover" style="background-image:url(/assets/book-{b["id"]}.jpg)">{b["name"][lang]}</span></div></div><div class="quote"><strong>{b["name"][lang]}</strong><p>{b["good"][0][lang][0]}</p><cite>{b["good"][0][lang][1]}</cite></div></li>' for b in BOOKS)

HOME = {
 'en': dict(
  path='/', other_path='/tr/', other_lang='tr', other_name='Türkçe', privacy_path='/privacy/',
  title='Howsday: close the day with one touch',
  desc='Was it good or was it hard? Touch once each evening and your day becomes a light in the sky. Now on the App Store.',
  lead='Close your day with one touch. Watch your days become lights in the sky, flowers, homes or gifts.',
  store='Now on the App Store', badge='Download on the App Store', hold='Press and hold to choose', hint='Press and hold the sun or the moon',
  h1='How was your day?', good='Good day', hard='Hard day',
  feel_plus='What did you feel most today?', feel_minus='What weighed on you most today?', again='Add another day',
  phones_h='Five themes, five worlds',
  phones_p='The same evening, a different place to keep it. Dusk comes free with the app. The others are sold separately: buy once, keep it for good. No subscription.',
  name_dusk='Dusk', head_dusk='Every day, a light', cap_dusk='Your days gather in the night sky. When the month ends, your good days become a constellation.',
  name_grove='Grove', head_grove='Every day, a flower', cap_grove='Your days grow in a garden. When the month ends, the seeds of hard days sprout too.',
  name_snow='Snow', head_snow='Every day, a home', cap_snow='Your village grows night by night. When the month ends, everyone gathers with their lanterns.',
  name_raid='Raid', head_raid='Every day, a companion', cap_raid='A pixel adventure. Close the day with a sword or a shield. When the month ends, everyone celebrates by the fire.',
  name_newyear='New Year', head_newyear='Every day, a gift', cap_newyear='Good days become gifts, hard days glass ornaments. When the month ends, reindeer bring them all to the big tree.',
  alt_dusk='Dusk theme: the lights of a month join into a constellation in the night sky',
  alt_grove='Grove theme: a month of flowers grows in a fenced garden',
  alt_snow='Snow theme: lit houses in a snowy village and villagers walking with lanterns',
  alt_raid='Raid theme: a sword closes the day in a pixel world, and companions gather around the camp fire',
  alt_newyear='New Year theme: a gift opens in front of the tree, and sleighs carry the month’s gifts past the moon',
  alt_sky='Howsday on iPhone: the stars of a month join into a stag',
  books_h='A quote for your evening',
  books_p='Add a book to your library and a new quote joins your card each evening, chosen for a good day or a hard one. Books are sold separately: buy once, keep them for good.',
  books_soon='Coming with version 1.1', books_today='Today’s quotes',
  yours_p='We never see your days. No account, no ads, no tracking.', yours_link='Privacy policy',
  pass_='This too shall pass.',
  feelings=feelings(
   [('Peaceful', 'Quiet days are worth keeping too.'), ('Excited', 'Hold on to what made today spark.'),
    ('Proud', 'Small steps are still steps.'), ('Grateful', 'Today gave you something. Let it stay.')],
   [('Tired', 'You carried a lot today. You can set it down now.'), ('Sad', 'Some days are just heavy. You still made it through.'),
    ('Hurt', 'What happened today mattered, and so do you.'), ('Tense', 'Take a slow breath. The day is done.')])),
 'tr': dict(
  path='/tr/', other_path='/', other_lang='en', other_name='English', privacy_path='/tr/privacy/',
  title='Howsday: günü tek dokunuşla kapat',
  desc='İyi mi geçti, zor mu? Her akşam bir kez dokun, günün gökyüzünde bir ışık olsun. Şimdi App Store’da.',
  lead='Gününü tek dokunuşla kapat. Günlerin gökyüzünde ışık, bahçede çiçek, köyde ev, kızakta hediye olsun.',
  store='Şimdi App Store’da', badge='App Store’dan indir', hold='Seçmek için basılı tut', hint='Güneşe ya da aya basılı tut',
  h1='Bugün nasıl geçti?', good='İyi geçti', hard='Zor geçti',
  feel_plus='Bugün en çok ne hissettin?', feel_minus='Bugün sana en çok ne ağır geldi?', again='Bir gün daha ekle',
  phones_h='Beş tema, beş ayrı dünya',
  phones_p='Akşam aynı akşam, günlerini sakladığın yer bambaşka. Samanyolu uygulamayla ücretsiz gelir. Diğerleri ayrı satılır: bir kez alırsın, hep senin olur. Abonelik yok.',
  name_dusk='Samanyolu', head_dusk='Her gün bir ışık', cap_dusk='Günlerin gece göğünde birikir. Ay bitince iyi günlerin takımyıldızına dönüşür.',
  name_grove='Orman', head_grove='Her gün bir çiçek', cap_grove='Günlerin bahçede büyür. Ay bitince zor günlerin tohumları da filizlenir.',
  name_snow='Karlı Köy', head_snow='Her gün bir ev', cap_snow='Köyün geceden geceye büyür. Ay bitince herkes fenerleriyle meydanda buluşur.',
  name_raid='Raid', head_raid='Her gün bir yoldaş', cap_raid='Piksel bir macera. Günü kılıçla ya da kalkanla kapatırsın. Ay bitince herkes ateşin başında kutlar.',
  name_newyear='Yılbaşı', head_newyear='Her gün bir hediye', cap_newyear='İyi günler hediye, zor günler cam süs olur. Ay bitince geyikler hepsini büyük ağaca taşır.',
  alt_dusk='Samanyolu teması: gece göğünde bir ayın ışıkları takımyıldızına dönüşüyor',
  alt_grove='Orman teması: çitli bahçede bir ayın çiçekleri büyüyor',
  alt_snow='Karlı Köy teması: ışıkları yanan evler ve fenerleriyle yürüyen köylüler',
  alt_raid='Raid teması: piksel dünyada gün kılıçla kapanıyor, yoldaşlar kamp ateşinin çevresinde toplanıyor',
  alt_newyear='Yılbaşı teması: ağacın önünde bir hediye açılıyor, kızaklar ayın hediyelerini gökyüzünde taşıyor',
  alt_sky='iPhone’da Howsday: bir ayın yıldızları geyik figüründe birleşiyor',
  books_h='Akşamına bir söz',
  books_p='Kitaplığına bir kitap ekle, her akşam kartına yeni bir söz gelsin. İyi günün sözü başka, zor günün sözü başka. Kitaplar ayrı satılır: bir kez alırsın, hep senin olur.',
  books_soon='1.1 sürümüyle geliyor', books_today='Bugünün sözleri',
  yours_p='Günlerini biz görmeyiz. Hesap yok, reklam yok, takip yok.', yours_link='Gizlilik politikası',
  pass_='Gün biter, ışığı kalır.',
  feelings=feelings(
   [('Huzurlu', 'Sakin günler de saklamaya değer.'), ('Heyecanlı', 'Bugünü parlatan şeyi aklında tut.'),
    ('Gururlu', 'Küçük adımlar da adımdır.'), ('Minnettar', 'Bugün sana bir şey verdi. Bırak kalsın.')],
   [('Yorgun', 'Bugün çok şey taşıdın. Artık bırakabilirsin.'), ('Üzgün', 'Bazı günler sadece ağırdır. Yine de bitirdin.'),
    ('Kırgın', 'Bugün olan önemliydi; sen de önemlisin.'), ('Gergin', 'Yavaşça bir nefes al. Gün bitti.')])),
}

def footer(lang):
    links = ([('/privacy/', 'Privacy'), ('/support/', 'Support')] if lang == 'en' else
             [('/tr/privacy/', 'Gizlilik'), ('/tr/support/', 'Destek'), ('/tr/kvkk/', 'KVKK')])
    a = '\n  '.join(f'<a href="{h}">{t}</a>' for h, t in links)
    return f'<footer class="foot">\n  {a}\n  <a href="https://www.youtube.com/@Howsdayapp" rel="noopener">YouTube</a>\n  <a href="https://www.instagram.com/howsdayapp/" rel="noopener">Instagram</a>\n  <a href="mailto:support@howsday.app">support@howsday.app</a>\n</footer>'

# --- Yasal sayfalar. Metin değişirse yürürlük tarihini de güncelle. ---
OWNER = 'Alican Kurt'
DOCS = {
 '/privacy/': dict(lang='en', other='/tr/privacy/', title='Privacy', desc='What Howsday stores, and what it never sends us.', body=f'''
<p class="date">Effective January 1, 2027</p>
<p>Howsday is made by {OWNER}. In short: your days, feelings and notes stay on your iPhone, or in your own iCloud if you turn on backup. We never receive them.</p>
<h2>What the app stores</h2>
<p>The app saves whether each day was good or hard, the feeling you picked, any note you write, the date, and your settings. All of it is kept on your device. There is no account, and the app does not send this information to us.</p>
<h2>iCloud backup</h2>
<p>If you turn on iCloud backup in the app, a copy of your days, feelings and notes is kept in your own iCloud account, so you can get them back on a new iPhone. It does not pass through our servers and we cannot see it. If you leave it off, the app does not make this copy.</p>
<p>If you back up your whole iPhone with iCloud or a computer, the app’s data may be part of that backup. Apple handles both under its own privacy policy, and we cannot open them.</p>
<h2>New lines</h2>
<p>From time to time the app checks howsday.app for new evening lines and downloads them. It asks everyone for the same file and sends nothing about you, your days or your feelings. As with any download, our hosting provider, GitHub, sees your IP address.</p>
<h2>Sharing a card</h2>
<p>If you tap Share, the app makes a picture of your day, month or year on your iPhone and hands it to the app you pick, or saves it to your photos. The picture shows your feelings and day counts, never your notes. Nothing is shared unless you choose to, and the picture does not come to us. Once you share it, the other app’s own policy applies.</p>
<h2>What we don’t do</h2>
<ul><li>We show no ads.</li><li>We use no analytics or tracking tools, in the app or on this site.</li><li>We do not sell or share personal data.</li></ul>
<h2>Purchases</h2>
<p>Themes and books are bought through Apple. Apple processes the payment; we never see your card or your name. Apple gives us sales figures that do not identify you.</p>
<h2>Reminders</h2>
<p>If you turn on the evening reminder, your iPhone schedules it by itself. Nothing is sent to a server.</p>
<h2>This website</h2>
<p>This site sets no cookies. What you touch on the home page is not saved or sent anywhere. Our hosting provider, GitHub, may briefly process technical data such as your IP address to deliver the pages and keep them secure.</p>
<h2>When you write to us</h2>
<p>If you email {MAIL}, we use your address and message only to answer you. We delete the conversation within a year, or sooner if you ask.</p>
<h2>Deleting your data</h2>
<p>Deleting the app removes its data from your iPhone. If you turned on iCloud backup, that copy stays in your iCloud until you delete it in your iPhone’s iCloud storage settings. To have your emails deleted, or to use any other right you have under the law where you live, write to us.</p>
<h2>Children</h2>
<p>The app does not collect personal data from anyone, including children.</p>
<h2>Changes</h2>
<p>If this policy changes, we update this page and the date at the top. If the app ever starts handling your days differently, we will tell you in the app first.</p>'''),
 '/tr/privacy/': dict(lang='tr', other='/privacy/', title='Gizlilik', desc='Howsday neyi saklar, neyi bize hiç göndermez.', body=f'''
<p class="date">Yürürlük tarihi: 1 Ocak 2027</p>
<p>Howsday’i geliştiren: {OWNER}. Kısaca: günlerin, duyguların ve notların iPhone’unda, yedeği açarsan bir de kendi iCloud’unda durur. Bize hiç ulaşmaz.</p>
<h2>Uygulamanın sakladıkları</h2>
<p>Uygulama her günün iyi mi zor mu geçtiğini, seçtiğin duyguyu, yazdıysan notunu, tarihi ve ayarlarını kaydeder. Bunların hepsi cihazında durur. Hesap yoktur; uygulama bu bilgileri bize göndermez.</p>
<h2>iCloud yedeği</h2>
<p>Uygulamada iCloud yedeğini açarsan günlerinin, duygularının ve notlarının bir kopyası kendi iCloud hesabında saklanır; yeni bir iPhone’a geçince geri gelir. Bu kopya bizim sunucularımızdan geçmez, biz göremeyiz. Kapalı bırakırsan uygulama bu kopyayı oluşturmaz.</p>
<p>iPhone’unun tamamını iCloud’a ya da bilgisayara yedekliyorsan uygulamanın verileri de o yedeğin içinde olabilir. İkisini de Apple kendi gizlilik politikasına göre işler, biz açamayız.</p>
<h2>Yeni sözler</h2>
<p>Uygulama ara sıra howsday.app’te yeni akşam sözleri var mı diye bakar, varsa indirir. Herkes için aynı dosyayı ister; seninle, günlerinle ya da duygularınla ilgili hiçbir şey göndermez. Her indirmede olduğu gibi barındırma hizmetimiz GitHub, IP adresini görür.</p>
<h2>Kart paylaşmak</h2>
<p>Paylaş’a basarsan uygulama gününün, ayının ya da yılının görselini iPhone’unda hazırlar; seçtiğin uygulamaya verir ya da fotoğraflarına kaydeder. Görselde hislerin ve gün sayıların bulunur, notların hiç bulunmaz. Sen istemeden hiçbir şey paylaşılmaz, görsel bize gelmez. Paylaştıktan sonra o uygulamanın kendi politikası geçerlidir.</p>
<h2>Yapmadıklarımız</h2>
<ul><li>Reklam göstermeyiz.</li><li>Uygulamada da bu sitede de analiz ya da takip aracı kullanmayız.</li><li>Kişisel veri satmaz, paylaşmayız.</li></ul>
<h2>Satın almalar</h2>
<p>Temalar ve kitaplar Apple üzerinden satın alınır. Ödemeyi Apple işler; kartını da adını da görmeyiz. Apple bize yalnızca kimliğini belli etmeyen satış rakamları verir.</p>
<h2>Hatırlatmalar</h2>
<p>Akşam hatırlatmasını açarsan bunu iPhone’un kendisi zamanlar. Hiçbir sunucuya bir şey gitmez.</p>
<h2>Bu site</h2>
<p>Bu site çerez kullanmaz. Ana sayfada dokunduğun seçenekler kaydedilmez, hiçbir yere gönderilmez. Barındırma hizmetimiz GitHub, sayfaları sana ulaştırmak ve güvende tutmak için IP adresi gibi teknik verileri kısa süreliğine işleyebilir.</p>
<h2>Bize yazdığında</h2>
<p>{MAIL} adresine yazarsan adresini ve mesajını yalnızca sana yanıt vermek için kullanırız. Yazışmayı en geç bir yıl içinde, istersen daha önce sileriz.</p>
<h2>Verilerini silmek</h2>
<p>Uygulamayı silince verileri de iPhone’undan silinir. iCloud yedeğini açtıysan oradaki kopya, sen iPhone’unun iCloud saklama alanı ayarlarından silene kadar kalır. E-postalarının silinmesi ya da yasal haklarını kullanmak için bize yazabilirsin. Türkiye’deysen <a href="/tr/kvkk/">KVKK aydınlatma metnine</a> de bak.</p>
<h2>Çocuklar</h2>
<p>Uygulama, çocuklar dahil hiç kimseden kişisel veri toplamaz.</p>
<h2>Değişiklikler</h2>
<p>Bu politika değişirse bu sayfayı ve üstteki tarihi güncelleriz. Uygulama günlerini farklı bir şekilde işlemeye başlayacak olursa bunu önce uygulamanın içinde söyleriz.</p>'''),
 '/support/': dict(lang='en', other='/tr/support/', title='Support', desc='Help with Howsday.', body=f'''
<p>Write to {MAIL}. A person reads every message. Telling us your iPhone model and iOS version helps.</p>
<h3>Where are my days kept?</h3>
<p>On your iPhone, and in your own iCloud if you turn on backup in the app. We cannot see them, and we cannot recover them if they are lost, so keep a backup.</p>
<h3>What happens if I delete the app?</h3>
<p>Your days are deleted from your iPhone with it. If you turned on iCloud backup, the copy in your iCloud stays.</p>
<h3>I bought a theme and it is missing. What now?</h3>
<p>Make sure you are signed in with the Apple Account you bought it with, then restore your purchases in the app. If it still does not appear, write to us.</p>
<h3>How do I get a refund?</h3>
<p>Apple handles refunds. Ask for one at <a href="https://reportaproblem.apple.com">reportaproblem.apple.com</a>.</p>
<h3>Is Howsday a medical app?</h3>
<p>No. It helps you notice your days; it does not diagnose or treat anything. If hard days keep coming, talk to someone you trust or a professional. If you are in danger, call your local emergency number.</p>'''),
 '/tr/support/': dict(lang='tr', other='/support/', title='Destek', desc='Howsday için yardım.', body=f'''
<p>{MAIL} adresine yaz. Her mesajı bir insan okur. iPhone modelini ve iOS sürümünü de yazarsan işimiz kolaylaşır.</p>
<h3>Günlerim nerede duruyor?</h3>
<p>iPhone’unda, uygulamada yedeği açarsan bir de kendi iCloud’unda. Biz göremeyiz, kaybolursa da geri getiremeyiz; bu yüzden yedeğin olsun.</p>
<h3>Uygulamayı silersem ne olur?</h3>
<p>Günlerin de iPhone’undan silinir. iCloud yedeğini açtıysan oradaki kopya kalır.</p>
<h3>Satın aldığım tema görünmüyor, ne yapayım?</h3>
<p>Temayı aldığın Apple hesabıyla giriş yaptığından emin ol, sonra uygulamadan satın almalarını geri yükle. Yine görünmezse bize yaz.</p>
<h3>Nasıl para iadesi alırım?</h3>
<p>İadeleri Apple yapar. <a href="https://reportaproblem.apple.com">reportaproblem.apple.com</a> adresinden isteyebilirsin.</p>
<h3>Howsday bir sağlık uygulaması mı?</h3>
<p>Hayır. Günlerini fark etmene yardım eder; teşhis koymaz, tedavi etmez. Zor günler üst üste geliyorsa güvendiğin biriyle ya da bir uzmanla konuş. Tehlikedeysen 112’yi ara.</p>'''),
 '/tr/kvkk/': dict(lang='tr', other=None, title='KVKK aydınlatma metni', desc='6698 sayılı Kanun kapsamında aydınlatma metni.', body=f'''
<p class="date">Yürürlük tarihi: 22 Aralık 2026</p>
<p>Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu’nun (KVKK) 10. maddesi uyarınca hazırlanmıştır.</p>
<h2>Veri sorumlusu</h2>
<p>{OWNER}<br>{MAIL}</p>
<h2>Uygulamadaki günlerin</h2>
<p>Günlerin, duyguların, notların ve ayarların kendi cihazında saklanır. Uygulamada iCloud yedeğini açarsan günlerinin, duygularının ve notlarının bir kopyası kendi iCloud hesabında da tutulur. Hiçbiri bize aktarılmaz, bu verilere erişemeyiz.</p>
<h2>İşlediğimiz veriler, amaç ve hukuki sebep</h2>
<ul>
<li><strong>Destek yazışmaları:</strong> Bize e-posta gönderirsen adın, e-posta adresin ve mesajının içeriği, sana yanıt vermek amacıyla işlenir. Hukuki sebep, ilgili kişinin temel haklarına zarar vermemek kaydıyla veri sorumlusunun meşru menfaatidir (m. 5/2-f). Duygu durumun ya da sağlığınla ilgili ayrıntıları yazmana gerek yok.</li>
<li><strong>Erişim kayıtları:</strong> Siteyi ziyaret ettiğinde ya da uygulama siteden yeni sözleri indirdiğinde IP adresi ve tarayıcı ya da uygulama bilgisi gibi teknik veriler, içeriğin sunulması ve güvenliği amacıyla barındırma hizmetimiz tarafından işlenebilir. Hukuki sebep aynıdır (m. 5/2-f).</li>
</ul>
<h2>Toplama yöntemi</h2>
<p>Veriler, gönderdiğin e-posta ve siteye senin ya da uygulamanın yaptığı bağlantı yoluyla elektronik ortamda toplanır.</p>
<h2>Aktarım</h2>
<p>E-posta ve barındırma hizmeti aldığımız firmalar (Hostinger ve GitHub) bu verileri bizim adımıza işler. Sunucuları yurt dışında olabilir; bu durumda aktarım KVKK’nın 9. maddesine uygun yapılır. Yasal zorunluluk dışında başka kimseyle paylaşmayız.</p>
<h2>Saklama süresi</h2>
<p>Destek yazışmalarını en geç bir yıl içinde sileriz.</p>
<h2>Hakların</h2>
<p>KVKK’nın 11. maddesi uyarınca şunları isteyebilirsin:</p>
<ul>
<li>verilerinin işlenip işlenmediğini ve işlendiyse buna ilişkin bilgiyi öğrenmek,</li>
<li>işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenmek,</li>
<li>yurt içinde ya da yurt dışında aktarıldığı kişileri bilmek,</li>
<li>eksik ya da yanlışsa düzeltilmesini, şartları oluştuysa silinmesini ya da yok edilmesini istemek,</li>
<li>düzeltme ve silme işlemlerinin, verilerin aktarıldığı kişilere bildirilmesini istemek,</li>
<li>yalnızca otomatik sistemlerle yapılan analiz sonucunda aleyhine çıkan bir sonuca itiraz etmek,</li>
<li>kanuna aykırı işleme yüzünden zarara uğradıysan zararının giderilmesini istemek.</li>
</ul>
<p>Başvurunu {MAIL} adresine gönderebilirsin. En geç 30 gün içinde ücretsiz yanıtlarız; ayrıca bir maliyet doğarsa Kurul’un tarifesindeki ücret istenebilir. Yanıtı yeterli bulmazsan Kişisel Verileri Koruma Kurulu’na şikâyette bulunabilirsin.</p>'''),
}

def render(name, d):
    s = (R / 'src' / name).read_text()
    for k, v in d.items(): s = s.replace('{{' + k.rstrip('_') + '}}', v)
    assert '{{' not in s, s[s.index('{{'):][:40]
    out = R / 'public' / d['path'].strip('/') / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s); print(d['path'])

for lang, d in HOME.items(): render('index.html', dict(d, lang=lang, app_store=APP_STORE[lang], to_tr=TO_TR if lang == 'en' else '', footer=footer(lang), quotes=quotes(lang), book_cards=book_cards(lang)))
for path, d in DOCS.items():
    en = d['lang'] == 'en'
    sw = f'<a class="lang" href="{d["other"]}" lang="{"tr" if en else "en"}">{"Türkçe" if en else "English"}</a>' if d['other'] else ''
    render('page.html', dict(lang=d['lang'], title=d['title'], desc=d['desc'], path=path, home='/' if en else '/tr/',
                             switch=sw, body=d['body'].strip(), footer=footer(d['lang'])))
