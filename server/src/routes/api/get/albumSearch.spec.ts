import { createAgent, fakeDeezer } from '../../../../tests/utils'

describe('albumSearch requests', () => {
	const agent = createAgent()
	let deezer: ReturnType<typeof fakeDeezer>

	beforeEach(() => {
		deezer = fakeDeezer()
	})

	it.each([
		['?term=eminem', 0, 30],
		['?term=eminem&start=10', 10, 30],
		['?term=eminem&ack=aa', 0, 30],
		['?term=eminem&ack=aa&start=10&nb=34', 10, 34]
	])('should search with %s', async (query, index, limit) => {
		const res = await agent.get(`/api/album-search/${query}`)

		expect(res.status).toBe(200)
		expect(deezer.searchMusic).toHaveBeenCalledWith('eminem', 'ALBUM', { index, limit })
	})

	it.each(['', '?term=', '?term=%20', '?start=10', '?ack=aa&start=10&nb=34'])(
		'should respond 400 to calls without term (%s)',
		async query => {
			const res = await agent.get(`/api/album-search/${query}`)

			expect(res.status).toBe(400)
			expect(deezer.searchMusic).not.toHaveBeenCalled()
		}
	)

	it('should respond with the details of the albums', async () => {
		const res = await agent.get('/api/album-search/?term=eminem')

		expect(res.body).toEqual({
			data: [
				{ ALB_ID: '1', DURATION: 150, NUMBER_TRACK: 2, LINK: 'https://deezer.com/album/1' },
				{ ALB_ID: '2', DURATION: 150, NUMBER_TRACK: 2, LINK: 'https://deezer.com/album/2' }
			],
			total: 2
		})
	})
})
