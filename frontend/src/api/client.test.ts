import axios, { AxiosError, type AxiosResponse } from 'axios'
import { changePin } from './client'

const request = {
  cardNumber: '4000000000000002',
  firstTimePin: '0000',
  documentNumber: 'A1234567',
  newPin: '1234',
  confirmPin: '1234',
}

function failWith(response?: Partial<AxiosResponse>) {
  vi.spyOn(axios, 'post').mockRejectedValue(
    new AxiosError('failed', undefined, undefined, undefined, response as AxiosResponse),
  )
}

afterEach(() => vi.restoreAllMocks())

test('passes on the error body sent by the server', async () => {
  const body = {
    status: 400,
    code: 'VALIDATION_FAILED',
    message: 'Check the form.',
    fieldErrors: [{ field: 'newPin', message: 'Must be 4 digits' }],
  }
  failWith({ status: 400, data: body })
  await expect(changePin(request)).rejects.toEqual(body)
})

test('reports a server that cannot be reached', async () => {
  failWith()
  await expect(changePin(request)).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' })
})

test('replaces a reply that is not an API error', async () => {
  failWith({ status: 502, data: '<html>Bad gateway</html>' })
  await expect(changePin(request)).rejects.toEqual({
    status: 502,
    code: 'INTERNAL_ERROR',
    message: 'Something went wrong. Please try again later.',
    fieldErrors: [],
  })
})
