import { describe, it, expect } from 'vite-plus/test'

import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { defineComponent, h } from 'vue'
import App from '../App.vue'

const makeRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: defineComponent({ render: () => h('div', 'home view') }) },
      { path: '/elsewhere', component: defineComponent({ render: () => h('div', 'other view') }) },
    ],
  })

describe('App', () => {
  it('renders the component matched by the current route', async () => {
    const router = makeRouter()
    await router.push('/')
    await router.isReady()

    const wrapper = mount(App, { global: { plugins: [router] } })

    expect(wrapper.text()).toContain('home view')
  })

  it('swaps the rendered view when the route changes', async () => {
    const router = makeRouter()
    await router.push('/')
    await router.isReady()

    const wrapper = mount(App, { global: { plugins: [router] } })
    await router.push('/elsewhere')
    await flushPromises()

    expect(wrapper.text()).toContain('other view')
    expect(wrapper.text()).not.toContain('home view')
  })
})
