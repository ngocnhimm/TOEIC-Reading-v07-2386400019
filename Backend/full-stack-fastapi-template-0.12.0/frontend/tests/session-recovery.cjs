// Local Vite regression test. Use a fresh browser context with synthetic session data.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
async function run() {
  const browser = await chromium.launch({channel:'chrome',args:['--disable-gpu']})
  try {
    const page = await browser.newPage({baseURL:'http://localhost:5173'})
    page.setDefaultTimeout(18000)
    const login = page.getByTestId('email-input')
    const error = page.getByTestId('error-component')
    const save = () => page.evaluate(() => localStorage.setItem('access_token','expired.test.token'))
    const read = () => page.evaluate(() => localStorage.getItem('access_token'))
    await page.goto('/')
    await login.waitFor()
    console.log('PASS guest')
    for (const path of ['/', '/login', '/exams']) {
      await save()
      await page.goto(path)
      await login.or(error).waitFor()
      assert.ok(await login.isVisible(), 'unexpected error page at '+path)
      assert.equal(await read(),null)
      console.log('PASS expired session',path)
    }
    await save()
    await page.route('**/api/v1/users/me',route=>route.fulfill({status:503,json:{detail:'Unavailable'}}))
    await page.goto('/')
    await error.waitFor()
    assert.equal(await read(),'expired.test.token')
    await page.unroute('**/api/v1/users/me')
    await page.getByRole('button',{name:'Thử lại'}).click()
    await login.waitFor()
    console.log('PASS temporary outage and retry')
    await page.route('**/api/v1/users/me', route => route.fulfill({
      json: {id:'example', email:'teacher@example.com', is_superuser:true, is_active:true}
    }))
    await page.route('**/api/v1/teacher/exams', route => route.fulfill({json:[]}))
    await save()
    await page.goto('/')
    await page.getByRole('heading',{name:'Bảng điều khiển giảng viên'}).waitFor()
    console.log('PASS mocked teacher profile')
    await page.unroute('**/api/v1/users/me')
    await page.route('**/api/v1/users/me', route => route.fulfill({json:{is_superuser:false}}))
    await page.goto('/')
    await login.waitFor()
    assert.equal(await read(),null)
    console.log('PASS mocked student profile')
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
