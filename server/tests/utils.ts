import request from 'supertest'
// @ts-expect-error
import deezer from 'deezer-js'
import { DeemixServer } from '../src/server'

export const VALID_ARL = 'valid-arl'

const artist = { name: 'Velvet Comet' }
const account = (id: number, name: string) => ({
	USER_ID: id,
	BLOG_NAME: name,
	LOVEDTRACKS_ID: id * 10,
	EXTRA_FAMILY: { IS_LOGGABLE_AS: true }
})

/** Stands in for Deezer, so the tests need no network and no account */
export function fakeDeezer() {
	const { GW } = deezer.gw
	const { API } = deezer.api

	return {
		userData: jest.spyOn(GW.prototype, 'get_user_data').mockImplementation(async function (this: any) {
			const cookies = await this.cookie_jar.getCookieString('https://www.deezer.com')
			if (!cookies.includes(`arl=${VALID_ARL}`)) return { USER: { USER_ID: 0 } }
			return {
				USER: {
					USER_ID: 1,
					MULTI_ACCOUNT: { ENABLED: true, IS_SUB_ACCOUNT: false },
					OPTIONS: { license_token: 'token', web_hq: true, web_lossless: true, license_country: 'US' },
					SETTING: { global: { language: 'en' } }
				}
			}
		}),
		children: jest
			.spyOn(GW.prototype, 'get_child_accounts')
			.mockImplementation(async () => [account(1, 'Parent'), account(2, 'Child')]),
		searchMusic: jest
			.spyOn(GW.prototype, 'search_music')
			.mockImplementation(async () => ({ data: [{ ALB_ID: '1' }, { ALB_ID: '2' }] })),
		albumPage: jest.spyOn(GW.prototype, 'get_album_page').mockImplementation(async id => ({
			DATA: { ALB_ID: id },
			SONGS: { total: 2, data: [{ DURATION: '100' }, { DURATION: '50' }] }
		})),
		album: jest.spyOn(API.prototype, 'get_album').mockImplementation(async id => ({ id, type: 'album', artist })),
		track: jest.spyOn(API.prototype, 'get_track').mockImplementation(async id => ({ id, type: 'track', artist }))
	}
}

/** The whole server, without listening on its port. An agent keeps its session between requests. */
export function createAgent() {
	const server = new DeemixServer('127.0.0.1', '6595', '/')
	server.deemixApp.deezerAvailable = 'yes'
	server.init()

	return request.agent(server.app)
}
