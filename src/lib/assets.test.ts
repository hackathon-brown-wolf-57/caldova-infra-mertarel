import { describe, it, expect } from 'vitest';
import { sortAssets, sortByLastInspection, formatInspectionDate, statusTagColor } from './assets';
import type { Asset } from '../types/asset';

function makeAsset(slug: string, lastInspection: string): Asset {
    return {
        slug,
        name: `Asset ${slug}`,
        type: 'Bridge',
        location: 'Utrecht, Utrecht',
        status: 'Operational',
        vital: false,
        availability: 99.5,
        commissioned: 1990,
        lastInspection,
        summary: 'A monitored asset.',
    };
}

describe('sortByLastInspection', () => {
    it('orders assets by last inspection date, newest first', () => {
        const assets = [
            makeAsset('a', '2026-10-01'),
            makeAsset('b', '2026-12-09'),
            makeAsset('c', '2026-11-15'),
        ];
        expect(sortByLastInspection(assets).map((a) => a.slug)).toEqual(['b', 'c', 'a']);
    });

    it('does not mutate the input array', () => {
        const assets = [makeAsset('a', '2026-10-01'), makeAsset('b', '2026-12-09')];
        const original = assets.map((a) => a.slug);
        sortByLastInspection(assets);
        expect(assets.map((a) => a.slug)).toEqual(original);
    });
});

describe('sortAssets', () => {
    const assets: Asset[] = [
        { ...makeAsset('c', '2026-11-15'), name: 'Charlie', availability: 98 },
        { ...makeAsset('a', '2026-10-01'), name: 'Alpha', availability: 95 },
        { ...makeAsset('b', '2026-12-09'), name: 'Bravo', availability: 99 },
    ];

    it.each([
        ['name-asc', ['a', 'b', 'c']],
        ['name-desc', ['c', 'b', 'a']],
        ['inspection-newest', ['b', 'c', 'a']],
        ['inspection-oldest', ['a', 'c', 'b']],
        ['availability-lowest', ['a', 'c', 'b']],
    ] as const)('sorts by %s without changing the input', (sort, expected) => {
        expect(sortAssets(assets, sort).map((asset) => asset.slug)).toEqual(expected);
        expect(assets.map((asset) => asset.slug)).toEqual(['c', 'a', 'b']);
    });

    it('preserves the input order for equal values and accepts an empty list', () => {
        const tied = [
            { ...makeAsset('first', '2026-01-01'), availability: 95 },
            { ...makeAsset('second', '2026-01-01'), availability: 95 },
        ];
        expect(sortAssets(tied, 'availability-lowest').map((asset) => asset.slug))
            .toEqual(['first', 'second']);
        expect(sortAssets([], 'name-asc')).toEqual([]);
    });
});

describe('formatInspectionDate', () => {
    it('formats an ISO date as a readable British English string', () => {
        expect(formatInspectionDate('2027-01-05')).toBe('5 January 2027');
    });

    it('returns the raw value when the date is unparseable', () => {
        expect(formatInspectionDate('not-a-date')).toBe('not-a-date');
    });
});

describe('statusTagColor', () => {
    it.each([
        ['Operational', 'green'],
        ['Degraded', 'amber'],
        ['Planned maintenance', 'slate'],
        ['Outage', 'red'],
    ] as const)('renders %s as %s', (status, color) => {
        expect(statusTagColor(status)).toBe(color);
    });
});
