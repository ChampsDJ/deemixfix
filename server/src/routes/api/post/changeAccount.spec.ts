import { createAgent, fakeDeezer, VALID_ARL } from '../../../../tests/utils'

describe('changeAccount requests', () => {
	const agent = createAgent()

	beforeEach(() => {
		fakeDeezer()
	})

	it('should change to the account with the given number', async () => {
		await agent.post('/api/loginArl').send({ arl: VALID_ARL })
		const res = await agent.post('/api/changeAccount/?child=1')

		expect(res.status).toBe(200)
		expect(res.body[0].name).toBe('Child')
		expect(res.body[1]).toBe('1')
	})

	it('should respond 400 to calls without a number', async () => {
		const res = await agent.post('/api/changeAccount/')

		expect(res.status).toBe(400)
		expect(res.body.errorCode).toBe('CA01')
	})
})
