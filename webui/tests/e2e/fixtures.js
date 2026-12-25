// Made-up music, so the tests never need Deezer, an account or the network.
const link = (type, id) => `https://www.deezer.com/${type}/${id}`
const img = id => `https://img.test/${id}.svg`

const artist = { id: 7, name: 'Velvet Comet', link: link('artist', 7) }

const track = (n, albumId = 1) => ({
  id: 1000 * albumId + n,
  type: 'track',
  title: `Track ${n}`,
  title_version: '',
  link: link('track', 1000 * albumId + n),
  duration: 180 + n,
  preview: `https://img.test/${n}.mp3`,
  explicit_lyrics: n === 2,
  track_position: n,
  selected: false,
  artist,
  album: { id: albumId, title: `Album ${albumId}`, cover_small: img(albumId), cover_medium: img(albumId) }
})
const many = (n, make) => Array.from({ length: n }, (_, i) => make(i + 1))

const album = id => ({
  id,
  title: `Album ${id}`,
  link: link('album', id),
  explicit_lyrics: false,
  label: 'Test Label',
  artist,
  tracks: many(12, n => track(n, id)),
  nb_tracks: 12,
  release_date: '2026-06-12',
  cover_medium: img(id),
  cover_xl: img(id)
})
const playlist = (id, size = 100) => ({
  id,
  title: `Playlist ${id}`,
  link: link('playlist', id),
  picture_medium: img(id),
  picture_xl: img(id),
  creation_date: '2026-01-02 00:00:00',
  creator: { name: 'Mossy' },
  user: { name: 'Mossy' },
  nb_tracks: size,
  tracks: many(size, n => track(n))
})
const release = id => ({
  id,
  title: `Release ${id}`,
  cover_small: img(id),
  release_date: `2025-01-${String(id).padStart(2, '0')}`,
  nb_tracks: id,
  link: link('album', id),
  record_type: 'album',
  explicit_lyrics: false
})

// What the search page gets: Deezer's internal format, in capitals
const searchTrack = n => ({
  SNG_ID: String(n), SNG_TITLE: `Found track ${n}`, VERSION: '', EXPLICIT_LYRICS: '0', DURATION: '200',
  ART_ID: '7', ART_NAME: 'Velvet Comet', ALB_ID: '1', ALB_TITLE: 'Album 1', ALB_PICTURE: 'a', MEDIA: [{ HREF: 'https://img.test/1.mp3' }]
})
const searchAlbum = n => ({ ALB_ID: String(n), ALB_TITLE: `Found album ${n}`, ALB_PICTURE: 'a', ART_NAME: 'Velvet Comet', NUMBER_TRACK: '10', EXPLICIT_ALBUM_CONTENT: { EXPLICIT_LYRICS_STATUS: 0 } })
const searchArtist = n => ({ ART_ID: String(n), ART_NAME: `Found artist ${n}`, ART_PICTURE: 'a', NB_FAN: 5 })
const searchPlaylist = n => ({ PLAYLIST_ID: String(n), TITLE: `Found playlist ${n}`, PLAYLIST_PICTURE: 'a', PICTURE_TYPE: 'playlist', PARENT_USERNAME: 'Mossy', NB_SONG: '20' })
const section = items => ({ data: items, count: items.length, total: items.length })

const settings = {
  downloadLocation: 'E:\\Music', tracknameTemplate: '%artist% - %title%', albumTracknameTemplate: '%tracknumber% - %title%',
  playlistTracknameTemplate: '%position% - %artist% - %title%', createPlaylistFolder: true, playlistNameTemplate: '%playlist%',
  createArtistFolder: true, artistNameTemplate: '%artist%', createAlbumFolder: true, albumNameTemplate: '%artist% - %album%',
  createCDFolder: true, createStructurePlaylist: false, createSingleFolder: false, padTracks: true, paddingSize: '0',
  illegalCharacterReplacer: '_', queueConcurrency: 3, maxBitrate: '3', feelingLucky: false, fallbackBitrate: false, fallbackSearch: false,
  fallbackISRC: false, logErrors: true, logSearched: false, overwriteFile: 'y', createM3U8File: true, playlistFilenameTemplate: 'playlist',
  syncedLyrics: false, embeddedArtworkSize: 1400, embeddedArtworkPNG: true, localArtworkSize: 1400, localArtworkFormat: 'jpg', saveArtwork: true,
  coverImageTemplate: 'cover', saveArtworkArtist: true, artistImageTemplate: 'folder', jpegImageQuality: 90, dateFormat: 'Y-M-D',
  albumVariousArtists: true, removeAlbumVersion: false, removeDuplicateArtists: true, featuredToTitle: '0', titleCasing: 'nothing',
  artistCasing: 'nothing', executeCommand: '', autoCheckForUpdates: false, clearQueueOnExit: false,
  tags: { title: true, artist: true, artists: false, album: true, cover: true, multiArtistSeparator: 'andFeat' }
}
const user = { id: 1, name: 'Test DJ', picture: '', country: 'US', can_stream_hq: true, can_stream_lossless: true }

const queueItem = (uuid, more = {}) => ({
  uuid, id: '1', type: 'album', title: `Queue ${uuid}`, artist: 'Mossy', cover: img(3), size: 10, bitrate: 3,
  downloaded: 0, failed: 0, progress: 0, conversion: 0, errors: [], ...more
})

module.exports = {
  album, playlist, queueItem, settings, user, img,
  api: {
    connect: () => ({ update: { currentCommit: 'test', deemixVersion: '3.6.21' }, autologin: false, currentUser: user, deezerAvailable: 'yes', spotifyEnabled: true, checkForUpdates: false }),
    getHome: () => ({ playlists: { data: many(10, n => playlist(n, 5)) }, albums: { data: many(10, n => album(n + 20)) } }),
    getQueue: () => ({ queue: {}, queueOrder: [] }),
    getSettings: () => ({ settings, defaultSettings: { ...settings, overwriteFile: 'n' }, spotifySettings: { clientId: 'id', clientSecret: 'secret', fallbackSearch: false } }),
    getCharts: () => ({ data: many(30, n => ({ id: n, title: n === 1 ? 'Worldwide' : `Country ${n}`, picture_medium: img(n) })) }),
    getChartTracks: () => ({ data: many(100, n => track(n)) }),
    getUserFavorites: () => ({ playlists: many(3, n => playlist(n, 5)), albums: many(3, n => album(n)), artists: many(2, n => ({ ...artist, id: n, picture_medium: img(n) })), tracks: many(4, n => ({ ...track(n), position: n })), lovedTracks: link('playlist', 99) }),
    getUserSpotifyPlaylists: () => [],
    spotifyStatus: () => ({ spotifyEnabled: true }),
    getTracklist: q => q.get('type') === 'album' ? album(Number(q.get('id'))) : q.get('type') === 'playlist' ? playlist(Number(q.get('id'))) : { ...artist, picture_xl: img(7), releases: { all: many(12, release), album: many(5, release) } },
    mainSearch: q => q.get('term') === 'nothing' ? { QUERY: 'nothing', ORDER: ['TRACK', 'ALBUM', 'ARTIST', 'PLAYLIST'], TOP_RESULT: [], TRACK: section([]), ALBUM: section([]), ARTIST: section([]), PLAYLIST: section([]) } : { QUERY: q.get('term'), ORDER: ['TOP_RESULT', 'TRACK', 'ALBUM', 'ARTIST', 'PLAYLIST'], TOP_RESULT: [{ type: 'artist', id: 7, title: 'Velvet Comet', picture: img(7), link: artist.link, nb_fan: 1234 }], TRACK: section(many(6, searchTrack)), ALBUM: section(many(6, searchAlbum)), ARTIST: section(many(6, searchArtist)), PLAYLIST: section(many(6, searchPlaylist)) },
    search: q => { const start = Number(q.get('start')); const type = q.get('type'); return { type, total: 60, next: start < 30 ? 'x?index=30' : '', data: many(30, n => type === 'track' ? { ...track(n + start), title: `Result ${n + start}` } : type === 'album' ? album(n + start) : type === 'artist' ? { ...artist, id: n + start, picture_medium: img(n) } : playlist(n + start, 2)) } },
    analyzeLink: () => ({ ...track(1), type: 'track', album: { id: 1, title: 'Album 1', cover_xl: img(1) }, isrc: 'TEST00000001', available_countries: ['US', 'CA'] })
  }
}
