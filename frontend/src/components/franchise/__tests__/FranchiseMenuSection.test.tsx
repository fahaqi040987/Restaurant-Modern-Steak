/*
 * Regression tests for the franchise package section.
 *
 * The component used to render `.filter(p => p.isActive)` straight off the API
 * payload, so an empty `packages` array (an admin disabling every package) is
 * truthy and produced a section with a header and no cards. It also trusted the
 * payload shape and rendered empty list items for blank highlights.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import type { FranchisePackage } from '@/hooks/useFranchiseContent'

const translations: Record<string, string> = {
  'franchise.menu.title': 'Paket Franchise',
  'franchise.menu.subtitle': 'Pilih paket franchise.',
  'franchise.menu.popular': 'Terpopuler',
  'franchise.nav.register': 'Daftar Sekarang',
  'franchise.investment.initialCapital.label': 'Modal Awal',
  'franchise.investment.initialCapital.starter': 'Rp 150 juta',
  'franchise.investment.initialCapital.premium': 'Rp 300 juta',
  'franchise.investment.initialCapital.signature': 'Rp 500 juta',
  'franchise.menu.starter.name': 'Paket Starter',
  'franchise.menu.starter.description': 'Untuk memulai.',
  'franchise.menu.starter.highlights': '10 menu unggulan, pelatihan staff, ',
  'franchise.menu.premium.name': 'Paket Premium',
  'franchise.menu.premium.description': 'Lebih lengkap.',
  'franchise.menu.premium.highlights': '20 menu lengkap, marketing support',
  'franchise.menu.signature.name': 'Paket Signature',
  'franchise.menu.signature.description': 'Paling eksklusif.',
  'franchise.menu.signature.highlights': 'Full menu, chef dedicated',
}

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => translations[key] ?? key,
    i18n: { language: 'id-ID' },
  }),
}))

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}))

const useScrollAnimation = vi.fn(() => ({ ref: { current: null }, isVisible: true }))
vi.mock('@/hooks/useScrollAnimation', () => ({
  useScrollAnimation: () => useScrollAnimation(),
}))

type ContentResult = {
  data: unknown
  isLoading: boolean
  locale: 'id' | 'en'
  getText: (field: { id: string; en: string } | undefined, locale: 'id' | 'en') => string
}

let contentResult: ContentResult = {
  data: undefined,
  isLoading: false,
  locale: 'id',
  getText: (field, locale) => (field ? field[locale] || field.id : ''),
}

vi.mock('@/hooks/useFranchiseContent', () => ({
  useFranchiseContent: () => contentResult,
}))

import { FranchiseMenuSection } from '../FranchiseMenuSection'

function pkg(overrides: Partial<FranchisePackage> = {}): FranchisePackage {
  return {
    slug: 'paket',
    name: { id: 'Nama ID', en: 'Name EN' },
    description: { id: 'Deskripsi', en: 'Description' },
    highlights: { id: 'satu, dua', en: 'one, two' },
    priceRange: { id: 'Rp 100 juta', en: 'IDR 100M' },
    isFeatured: false,
    sortOrder: 0,
    isActive: true,
    ...overrides,
  }
}

function renderSection() {
  return render(<FranchiseMenuSection />)
}

describe('FranchiseMenuSection', () => {
  beforeEach(() => {
    contentResult = {
      data: undefined,
      isLoading: false,
      locale: 'id',
      getText: (field, locale) => (field ? field[locale] || field.id : ''),
    }
  })

  it('renders the API packages ordered by sortOrder, skipping inactive ones', () => {
    contentResult.data = {
      packages: {
        packages: [
          pkg({ slug: 'c', name: { id: 'Paket C', en: 'Package C' }, sortOrder: 3 }),
          pkg({ slug: 'a', name: { id: 'Paket A', en: 'Package A' }, sortOrder: 1 }),
          pkg({ slug: 'off', name: { id: 'Nonaktif', en: 'Inactive' }, isActive: false }),
          pkg({ slug: 'b', name: { id: 'Paket B', en: 'Package B' }, sortOrder: 2 }),
        ],
      },
    }

    renderSection()

    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(headings).toEqual(['Paket A', 'Paket B', 'Paket C'])
  })

  it('falls back to the static packages when the API returns an empty list', () => {
    contentResult.data = { packages: { packages: [] } }

    renderSection()

    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(headings).toEqual(['Paket Starter', 'Paket Premium', 'Paket Signature'])
  })

  it('falls back to the static packages when the payload has no packages key', () => {
    contentResult.data = {}

    renderSection()

    expect(screen.getByText('Paket Premium')).toBeInTheDocument()
  })

  it('falls back when the payload is not an array (unexpected API shape)', () => {
    contentResult.data = { packages: { packages: 'oops' } }

    expect(() => renderSection()).not.toThrow()
    expect(screen.getByText('Paket Starter')).toBeInTheDocument()
  })

  it('splits, trims and drops blank highlights', () => {
    contentResult.data = {
      packages: {
        packages: [pkg({ highlights: { id: 'satu, dua , ', en: 'one, two' } })],
      },
    }

    renderSection()

    const items = screen.getAllByRole('listitem').map((li) => li.textContent)
    // 'satu, dua , ' => ['satu', 'dua'] — the trailing blank entry is dropped
    expect(items).toEqual(['satu', 'dua'])
  })

  it('marks only the featured package with the popular badge', () => {
    contentResult.data = {
      packages: {
        packages: [
          pkg({ slug: 'a', name: { id: 'Biasa', en: 'Plain' }, isFeatured: false }),
          pkg({ slug: 'b', name: { id: 'Unggulan', en: 'Featured' }, isFeatured: true }),
        ],
      },
    }

    renderSection()

    expect(screen.getAllByText('Terpopuler')).toHaveLength(1)
  })

  it('shows a loading indicator while the content is fetching', () => {
    contentResult.isLoading = true

    const { container } = renderSection()

    expect(container.querySelector('.animate-spin')).not.toBeNull()
    expect(screen.queryByText('Paket Franchise')).not.toBeInTheDocument()
  })

  it('links every card to the application form', () => {
    renderSection()

    const links = screen.getAllByRole('link', { name: 'Daftar Sekarang' })
    expect(links).toHaveLength(3)
    links.forEach((link) => expect(link).toHaveAttribute('href', '/site/franchise/apply'))
  })
})
