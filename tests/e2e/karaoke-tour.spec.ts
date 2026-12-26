import {test,expect} from '@playwright/test'

test('karaoke guide opens on demand and returns to search',async ({page})=>{
 await page.goto('./#/home')
 const tour = page.locator('dialog.amTour')
 await expect(tour).toHaveCount(0)
 await page.locator('.amTourLaunch').click()
 await expect(tour).toBeVisible()
 const dots = tour.locator('.tourDots button')
 for (let i=0;i<await dots.count();i++){
   if(i>0) await tour.locator('.tourAction').click()
   await expect(tour.locator('.tourAction')).toHaveText(i===8?/Спеть караоке|Sing a song/:/Далее|Next/)
   await expect(dots.nth(i)).toHaveAttribute('aria-current','true')
   await expect.poll(()=>tour.locator('video').evaluate(v=>(v as HTMLVideoElement).videoWidth)).toBeGreaterThan(0)
 }
 await page.keyboard.press('Escape')
 await expect(tour).toBeVisible()
 await tour.locator('.tourAction').click()
 await expect(page).toHaveURL(/#\/search/)
})
