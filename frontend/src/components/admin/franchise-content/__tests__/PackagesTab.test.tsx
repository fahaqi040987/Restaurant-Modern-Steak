/*
 * Regression tests for the admin franchise package editor.
 *
 * The section that renders these packages publicly had to start tolerating a
 * non-array `packages` payload (see FranchiseMenuSection). The editor is the
 * screen an admin needs in order to repair exactly that kind of corruption, but
 * it called `pkgData.packages.map(...)` unguarded and crashed on it.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'

let contentResult: { data: unknown; isLoading: boolean }

vi.mock('@/hooks/useFranchiseContent', () => ({
  useFranchiseContent: () => contentResult,
  useUpdateFranchiseContent: () => ({ mutate: vi.fn(), isPending: false }),
}))

import { PackagesTab } from '../PackagesTab'

function pkg(slug: string, nameId: string) {
  return {
    slug,
    name: { id: nameId, en: nameId },
    description: { id: 'Deskripsi', en: 'Description' },
    highlights: { id: 'satu, dua', en: 'one, two' },
    priceRange: { id: 'Rp 100 juta', en: 'IDR 100M' },
    isFeatured: false,
    sortOrder: 0,
    isActive: true,
  }
}

describe('PackagesTab', () => {
  beforeEach(() => {
    contentResult = { data: undefined, isLoading: false }
  })

  it('loads the packages returned by the API into the editor', () => {
    contentResult.data = { packages: { packages: [pkg('starter', 'Paket Starter')] } }

    render(<PackagesTab />)

    // The card title shows the Indonesian name; the same string then appears
    // twice more as the value of the id/en name inputs.
    expect(screen.getByText('Paket Starter')).toBeInTheDocument()
    expect(screen.getAllByDisplayValue('Paket Starter')).toHaveLength(2)
  })

  it('does not crash when the payload is not an array', () => {
    contentResult.data = { packages: { packages: 'oops' } }

    expect(() => render(<PackagesTab />)).not.toThrow()
    // Falls back to a single empty package so the admin can still edit and save.
    expect(screen.getByText('Paket 1')).toBeInTheDocument()
  })
})
