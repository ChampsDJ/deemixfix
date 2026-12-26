import { createAgent } from '../../tests/utils'

describe('root path requests', () => {
	const agent = createAgent()

	it('responds with the page to the GET method', async () => {
		const result = await agent.get('/')

		expect(result.status).toBe(200)
		expect(result.text).toContain('<title>deemix</title>')
	})

	it.each(['post', 'patch', 'delete'] as const)('responds 404 to the %s method', async method => {
		expect((await agent[method]('/')).status).toBe(404)
	})

	it('responds with the page to the routes of the web UI', async () => {
		const result = await agent.get('/settings')

		expect(result.status).toBe(200)
		expect(result.text).toContain('<title>deemix</title>')
	})

	it('says so when an API endpoint does not exist', async () => {
		expect((await agent.get('/api/nope')).body.error).toBe("API endpoint doesn't exist")
	})
})
