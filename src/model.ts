export const site = {
  title: "Murasame's Blog",
  url: 'https://blog.shirayukinoa.top',
  greeting: 'Ciallo～(∠・ω< )⌒★',
  bio: '我已经下了决心，要与深爱的少女一起在这片土地生活下去。我对此无比自豪。',
  avatar: '/images/Murasame.jpg',
  github: 'https://github.com/LeiSureLyYrsc',
  email: 'mailto:contact@shirayukinoa.top',
  qq: 'https://qm.qq.com/q/EHO5FhUHIW',
  license: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
}

export const pages: Record<string, string> = {
  '/': '首页',
  '/archive/': '归档',
  '/friends/': '友链',
  '/about/': '关于',
  '/donate/': '赞助',
  '/contact/': '联系',
}
export type Post = {
  path: string
  title: string
  date: string
  category: string
  tags: string[]
  summary: string
  cover: string
  minutes: number
}
export type Heading = { id: string; title: string; level: number }
export type Page = {
  path: string
  title: string
  posts: Post[]
  html?: string
  headings?: Heading[]
}
