/*
 * Regression tests for the franchise interest form.
 *
 * The form used to "submit" by awaiting a 1.5s timeout and flipping a local
 * `isSubmitted` flag — nothing ever reached the backend, so every application
 * was silently dropped. These tests pin the real behaviour: the application is
 * posted through the public contact endpoint with subject `franchise`.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const submitContactForm = vi.fn()

vi.mock('@/api/client', () => ({
  apiClient: { submitContactForm: (...args: unknown[]) => submitContactForm(...args) },
  default: { submitContactForm: (...args: unknown[]) => submitContactForm(...args) },
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
    i18n: { language: 'id' },
  }),
}))

import { ApplicationForm } from '../ApplicationForm'

function renderForm() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <ApplicationForm />
    </QueryClientProvider>
  )
}

/**
 * jsdom (unlike a browser) does not dispatch a `submit` event when a submit
 * button is clicked, so the form is submitted directly.
 */
function submitForm() {
  const form = screen.getByRole('button', { name: 'franchise.apply.submit' }).closest('form')
  if (!form) throw new Error('form not rendered')
  fireEvent.submit(form)
}

async function fillValidForm() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('franchise.apply.name'), 'Budi Santoso')
  await user.type(screen.getByLabelText('franchise.apply.email'), 'budi@example.com')
  await user.type(screen.getByLabelText('franchise.apply.phone'), '081234567890')
  await user.type(screen.getByLabelText('franchise.apply.location'), 'Bandung')
  return user
}

describe('ApplicationForm', () => {
  beforeEach(() => {
    submitContactForm.mockReset()
  })

  it('submits the application to the contact API with subject "franchise"', async () => {
    submitContactForm.mockResolvedValue({ id: 'sub-1' })

    renderForm()
    await fillValidForm()
    submitForm()

    await waitFor(() => expect(submitContactForm).toHaveBeenCalledTimes(1))

    const payload = submitContactForm.mock.calls[0][0]
    expect(payload).toMatchObject({
      name: 'Budi Santoso',
      email: 'budi@example.com',
      phone: '081234567890',
      subject: 'franchise',
    })
    // The contact table has no `location` column, so it is carried in the body
    expect(payload.message).toContain('Bandung')
  })

  it('shows the success screen only after the API accepts the application', async () => {
    submitContactForm.mockResolvedValue({ id: 'sub-1' })

    renderForm()
    await fillValidForm()
    submitForm()

    expect(await screen.findByText('franchise.apply.success')).toBeInTheDocument()
  })

  it('surfaces an error and stays on the form when the API fails', async () => {
    submitContactForm.mockRejectedValue(new Error('Network down'))

    renderForm()
    await fillValidForm()
    submitForm()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Pendaftaran gagal dikirim')
    expect(screen.queryByText('franchise.apply.success')).not.toBeInTheDocument()
    // Input is preserved so the applicant does not have to retype everything
    expect(screen.getByLabelText('franchise.apply.name')).toHaveValue('Budi Santoso')
  })

  it('does not call the API when required fields are empty', async () => {
    renderForm()

    submitForm()

    await waitFor(() => expect(screen.getByText('franchise.apply.validation.nameRequired')).toBeInTheDocument())
    expect(submitContactForm).not.toHaveBeenCalled()
  })
})
