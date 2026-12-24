import type { Element } from '../data/types'

const GENERATES: Record<Element, Element> = {
  kim: 'thuy',
  thuy: 'moc',
  moc: 'hoa',
  hoa: 'tho',
  tho: 'kim',
}

const OVERCOMES: Record<Element, Element> = {
  kim: 'moc',
  moc: 'tho',
  tho: 'thuy',
  thuy: 'hoa',
  hoa: 'kim',
}

export function generates(a: Element, b: Element): boolean {
  return GENERATES[a] === b
}

export function overcomes(a: Element, b: Element): boolean {
  return OVERCOMES[a] === b
}
