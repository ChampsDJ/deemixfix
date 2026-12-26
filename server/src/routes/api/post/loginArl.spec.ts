import { createAgent, fakeDeezer, VALID_ARL } from '../../../../tests/utils'

describe('loginArl requests', () => {
	let deezer: ReturnType<typeof fakeDeezer>

	beforeEach(() => {
		deezer = fakeDeezer()
	})

	it.each([{}, { dummy: 'test' }, { email: 'aaa@aa.com' }])('should respond 400 to calls without arl (%j)', async body => {
		const res = await createAgent().post('/api/loginArl').send(body)

		expect(res.status).toBe(400)
	})

	it('should login using ARL, once', async () => {
		const agent = createAgent()
		const first = await agent.post('/api/loginArl').send({ arl: VALID_ARL })

		expect(first.status).toBe(200)
		expect(first.body).toMatchObject({ status: 1, arl: VALID_ARL, user: { name: 'Parent' }, currentChild: 0 })

		const second = await agent.post('/api/loginArl').send({ arl: VALID_ARL })

		expect(second.body.status).toBe(2)
	})

	it('should login to the chosen family account', async () => {
		const res = await createAgent().post('/api/loginArl').send({ arl: VALID_ARL, child: 1 })

		expect(res.body).toMatchObject({ status: 1, user: { name: 'Child' }, currentChild: 1 })
	})

	it('should not login using wrong ARL', async () => {
		const res = await createAgent().post('/api/loginArl').send({ arl: 'abcdef1234' })

		expect(res.status).toBe(200)
		expect(res.body.status).toBe(0)
	})

	it('should not login when Deezer fails', async () => {
		deezer.userData.mockRejectedValueOnce(new Error('down'))
		const res = await createAgent().post('/api/loginArl').send({ arl: VALID_ARL })

		expect(res.status).toBe(200)
		expect(res.body.status).toBe(0)
	})
})
