import { projects } from './projects'

export interface TagGroup {
  title: string
  tags: string[]
}

/** The card-catalog drawers. Every tag used by a project must appear in exactly one group. */
const GROUPS: TagGroup[] = [
  { title: 'Languages', tags: ['Swift', 'TypeScript', 'JavaScript', 'JSON'] },
  {
    title: 'React · React Native',
    tags: [
      'React Native', 'Expo', 'Expo Router', 'NativeWind', 'Reanimated', 'Gesture Handler', 'Skia',
      'Reanimated Carousel', 'Gifted Charts', 'Expo Image', 'expo-calendar', 'NativeModules', 'FlatList', 'WebView',
      'React Hook Form', 'Zod', 'react-i18next', 'react-native-game-engine', 'Matter.js', 'React', 'Next.js',
      'Tailwind CSS', 'next-intl', 'Embla Carousel', 'react-pdf',
    ],
  },
  {
    title: 'Apple frameworks',
    tags: [
      'UIKit', 'SwiftUI', 'ARKit', 'RealityKit', 'SceneKit', 'SpriteKit', 'GameKit', 'Reality Composer Pro',
      'ActivityKit', 'WidgetKit', 'PencilKit', 'CoreML', 'Vision', 'NaturalLanguage', 'Create ML', 'CoreImage',
      'ImageIO', 'TabularData', 'CoreMotion', 'CoreLocation', 'MapKit', 'AVKit', 'Photos', 'LocalAuthentication',
      'AudioToolbox', 'WebKit', 'Combine', 'CoreData', 'CoreAnimation', 'UserDefaults', 'Foundation', 'Cocoa',
      'Swift Package Manager',
    ],
  },
  {
    title: 'Data · Network',
    tags: ['REST APIs', 'TanStack Query', 'Axios', 'Alamofire', 'Firebase', 'Realm', 'Storyblok'],
  },
  {
    title: 'Libraries',
    tags: ['MessageKit', 'InputBarAccessoryView', 'SDWebImage', 'JGProgressHUD', 'GoogleSignIn', 'Facebook Login', 'Spring'],
  },
  { title: 'Tools · AI', tags: ['Claude Code', 'Codex', 'MCP', 'Cypress', 'UI Tests', 'Figma'] },
]

export const tagCount: Record<string, number> = {}
for (const p of projects) for (const t of p.tech) tagCount[t] = (tagCount[t] ?? 0) + 1

const grouped = new Set(GROUPS.flatMap((g) => g.tags))
const orphans = Object.keys(tagCount).filter((t) => !grouped.has(t))
if (orphans.length && import.meta.env.DEV) console.warn('Tags without a catalog group:', orphans)

export const tagGroups: TagGroup[] = [
  ...GROUPS.map((g) => ({ ...g, tags: g.tags.filter((t) => tagCount[t]) })),
  ...(orphans.length ? [{ title: 'Other', tags: orphans }] : []),
]

export function projectMatches(tech: string[], selected: string[]): boolean {
  return selected.length === 0 || selected.some((t) => tech.includes(t))
}
