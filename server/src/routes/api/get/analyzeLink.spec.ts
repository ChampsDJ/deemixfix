import { createAgent, fakeDeezer } from '../../../../tests/utils'

describe('analyzeLink requests', () => {
	const agent = createAgent()
	let deezer: ReturnType<typeof fakeDeezer>

	beforeEach(() => {
		deezer = fakeDeezer()
	})

	it('should respond album analyzed data', async () => {
		const res = await agent.get('/api/analyzeLink/?term=https://www.deezer.com/en/album/100896762')

		expect(res.status).toBe(200)
		expect(res.body.type).toBe('album')
		expect(deezer.album).toHaveBeenCalledWith('100896762')
	})

	it('should respond track analyzed data', async () => {
		const res = await agent.get('/api/analyzeLink/?term=https://www.deezer.com/en/track/1283264142')

		expect(res.status).toBe(200)
		expect(res.body.type).toBe('track')
		expect(deezer.track).toHaveBeenCalledWith('1283264142')
	})

	it('should respond with an error to calls with not supported term', async () => {
		const res = await agent.get('/api/analyzeLink/?term=https://www.deezer.com/en/artist/15166511')

		expect(res.status).toBe(400)
		expect(res.body.errorMessage).toBe('Not supported')
	})

	it('should respond with an error to calls without term', async () => {
		const res = await agent.get('/api/analyzeLink/')

		expect(res.status).toBe(400)
		expect(res.body.errorCode).toBe('AL01')
	})

	it('should respond 500 when Deezer fails', async () => {
		deezer.album.mockRejectedValueOnce(new Error('down'))
		const res = await agent.get('/api/analyzeLink/?term=https://www.deezer.com/en/album/1')

		expect(res.status).toBe(500)
		expect(res.body.errorCode).toBe('AL03')
	})
})
