import createNextIntlPlugin from 'next-intl/plugin';

// 인자값 없이 호출하여 기본 경로인 ./src/i18n.ts를 바라보게 합니다.
const withNextIntl = createNextIntlPlugin();

// 반찬 50종 옛 슬러그 -> 새 슬러그 매핑 (1단계 리다이렉트, 연쇄 없음)
const BANCHAN_SLUG_REDIRECTS = [
  ['gyeran-mari-01', 'gyeran-mari'],
  ['myeolchi-bokkeum-02', 'myeolchi-bokkeum'],
  ['dubu-jorim-03', 'dubu-jorim'],
  ['jinmichae-muchim-04', 'jinmichae-muchim'],
  ['sogogi-jangjorim-05', 'sogogi-jangjorim'],
  ['kongnamul-muchim-06', 'kongnamul-muchim'],
  ['sigeumchi-namul-07', 'sigeumchi-namul'],
  ['gamjachae-bokkeum-08', 'gamjachae-bokkeum'],
  ['eomuk-bokkeum-09', 'eomuk-bokkeum'],
  ['oi-muchim-10', 'oi-muchim'],
  ['aehobak-bokkeum-11', 'aehobak-bokkeum'],
  ['gaji-namul-12', 'gaji-namul'],
  ['kimchi-bokkeum-13', 'kimchi-bokkeum'],
  ['mechurial-jorim-14', 'mechurial-jorim'],
  ['sosiji-yachae-bokkeum-15', 'sosiji-yachae-bokkeum'],
  ['musaengchae-16', 'musaengchae'],
  ['kkaennip-jangajji-17', 'kkaennip-jangajji'],
  ['miyeokjulgi-bokkeum-18', 'miyeokjulgi-bokkeum'],
  ['gosari-namul-19', 'gosari-namul'],
  ['doraji-muchim-20', 'doraji-muchim'],
  ['gamja-jorim-21', 'gamja-jorim'],
  ['kwarigochu-myeolchi-bokkeum-22', 'kkwarigochu-myeolchi-bokkeum'],
  ['maneuljong-bokkeum-23', 'maneuljong-bokkeum'],
  ['mumallangi-muchim-24', 'mumallangi-muchim'],
  ['pa-kimchi-25', 'pa-kimchi'],
  ['baechu-geotjeori-26', 'baechu-geotjeori'],
  ['yangpa-jangajji-27', 'yangpa-jangajji'],
  ['kkomak-muchim-28', 'kkomak-muchim'],
  ['beoseot-bokkeum-29', 'beoseot-bokkeum'],
  ['jeyuk-bokkeum-30', 'jeyuk-bokkeum'],
  ['ojingeo-bokkeum-31', 'ojingeo-bokkeum'],
  ['japchae-32', 'japchae'],
  ['kimchijeon-33', 'kimchijeon'],
  ['gyeranjjim-34', 'gyeranjjim'],
  ['danmuji-muchim-35', 'danmuji-muchim'],
  ['uong-jorim-36', 'ueong-jorim'],
  ['yeongeun-jorim-37', 'yeongeun-jorim'],
  ['bugeopo-muchim-38', 'bugeopo-muchim'],
  ['totnamul-muchim-39', 'totnamul-muchim'],
  ['kongjaban-40', 'kongjaban'],
  ['myeongranjeot-muchim-41', 'myeongranjeot-muchim'],
  ['cheonggyeongchae-bokkeum-42', 'cheonggyeongchae-bokkeum'],
  ['tangpyeongchae-43', 'tangpyeongchae'],
  ['deodeok-gui-44', 'deodeok-gui'],
  ['gochu-jangajji-45', 'gochu-jangajji'],
  ['chwinamul-muchim-46', 'chwinamul-muchim'],
  ['maneul-jangajji-47', 'maneul-jangajji'],
  ['sangchu-geotjeori-48', 'sangchu-geotjeori'],
  ['dotorimuk-muchim-49', 'dotorimuk-muchim'],
  ['minari-namul-50', 'minari-namul'],
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    const allLocalePattern = ':locale(ko|en|ja|zh|es|fr|ar|ru)';
    const foreignLocalePattern = ':locale(en|ja|zh|es|fr|ar|ru)';
    return [
      // 폐지된 C6(부각·튀각) -> C5(튀김·부각·튀각) 301 영구 리다이렉트
      {
        source: `/${allLocalePattern}/banchan/type/C6`,
        destination: '/:locale/banchan/type/C5',
        statusCode: 301,
      },
      // F3(순대) -> S4(순대) 301 영구 리다이렉트
      {
        source: `/${allLocalePattern}/banchan/type/F3`,
        destination: '/:locale/banchan/type/S4',
        statusCode: 301,
      },
      ...BANCHAN_SLUG_REDIRECTS.flatMap(([oldSlug, newSlug]) => [
        // (1) 한국어 옛 주소 -> 새 주소 (영구 308)
        {
          source: `/ko/banchan/${oldSlug}`,
          destination: `/ko/banchan/${newSlug}`,
          permanent: true,
        },
        // (2) 외국어 7개 옛 주소 -> 한국어 새 주소 (임시 307)
        {
          source: `/${foreignLocalePattern}/banchan/${oldSlug}`,
          destination: `/ko/banchan/${newSlug}`,
          permanent: false,
        },
        // (3) 외국어 7개 새 주소 직접 유입 -> 한국어 새 주소 (임시 307)
        {
          source: `/${foreignLocalePattern}/banchan/${newSlug}`,
          destination: `/ko/banchan/${newSlug}`,
          permanent: false,
        },
      ]),
    ];
  },
};

export default withNextIntl(nextConfig);
