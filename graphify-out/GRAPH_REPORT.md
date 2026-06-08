# Graph Report - freecom-ai  (2026-06-08)

## Corpus Check
- 467 files · ~403,830 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1548 nodes · 1928 edges · 52 communities detected
- Extraction: 71% EXTRACTED · 29% INFERRED · 0% AMBIGUOUS · INFERRED: 552 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 55|Community 55]]
- [[_COMMUNITY_Community 56|Community 56]]
- [[_COMMUNITY_Community 61|Community 61]]
- [[_COMMUNITY_Community 62|Community 62]]
- [[_COMMUNITY_Community 64|Community 64]]
- [[_COMMUNITY_Community 70|Community 70]]
- [[_COMMUNITY_Community 74|Community 74]]
- [[_COMMUNITY_Community 76|Community 76]]
- [[_COMMUNITY_Community 77|Community 77]]
- [[_COMMUNITY_Community 79|Community 79]]
- [[_COMMUNITY_Community 80|Community 80]]
- [[_COMMUNITY_Community 81|Community 81]]
- [[_COMMUNITY_Community 89|Community 89]]
- [[_COMMUNITY_Community 94|Community 94]]
- [[_COMMUNITY_Community 103|Community 103]]
- [[_COMMUNITY_Community 111|Community 111]]
- [[_COMMUNITY_Community 114|Community 114]]

## God Nodes (most connected - your core abstractions)
1. `createServerSupabaseClient()` - 220 edges
2. `verifyAdmin()` - 112 edges
3. `logAdminAction()` - 55 edges
4. `DELETE()` - 16 edges
5. `PUT()` - 16 edges
6. `GET()` - 15 edges
7. `GET()` - 14 edges
8. `fetchData()` - 14 edges
9. `RateLimitStore` - 13 edges
10. `sendEmail()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --calls--> `createServerSupabaseClient()`  [INFERRED]
  src\app\api\ai\seo-audit\route.ts → src\lib\supabase\server.ts
- `POST()` --calls--> `createServerSupabaseClient()`  [INFERRED]
  src\app\api\notifications\route.ts → src\lib\supabase\server.ts
- `PUT()` --calls--> `createServerSupabaseClient()`  [INFERRED]
  src\app\api\notifications\route.ts → src\lib\supabase\server.ts
- `POST()` --calls--> `createServerSupabaseClient()`  [INFERRED]
  src\app\api\reviews\route.ts → src\lib\supabase\server.ts
- `POST()` --calls--> `sendAdminAlert()`  [INFERRED]
  src\app\api\webhooks\paddle\route.ts → src\lib\email\index.ts

## Communities

### Community 0 - "Community 0"
Cohesion: 0.01
Nodes (166): GET(), logAdminAction(), addAdminEmail(), removeAdminEmail(), verifyAdmin(), GET(), PATCH(), POST() (+158 more)

### Community 1 - "Community 1"
Cohesion: 0.03
Nodes (45): handleBulkDownload(), getEditedValue(), handleSave(), hasChanges(), toggleActive(), updateEdit(), cachedFetch(), clearAllCache() (+37 more)

### Community 2 - "Community 2"
Cohesion: 0.04
Nodes (37): POST(), GET(), GET(), isAdmin(), PATCH(), POST(), compareTiers(), getCreditsForTier() (+29 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (39): fetchData(), handleStatusChange(), calculateBestSellingProducts(), calculateConversionFunnel(), calculateCustomerMetrics(), calculateRevenueByPeriod(), calculateSubscriberMetrics(), calculateUnderperformingProducts() (+31 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (34): GET(), getEmailSubject(), POST(), POST(), GET(), getChurnedSubscribers(), getInactiveSubscribers(), getNewSubscribers() (+26 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (7): checkAdminAndFetch(), getStatusColor(), handleAddTag(), handleImageUpload(), handleSave(), handleSubmit(), handleTagKeyDown()

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (16): handleAction(), deleteCategory(), handleCategoryDragEnd(), handleCategorySubmit(), handleDragEnd(), handleFaqSubmit(), resetCategoryForm(), resetFaqForm() (+8 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (10): checkAdminAndFetch(), handleAddTag(), handleImageUpload(), handleNameChange(), handleSubmit(), handleTagKeyDown(), fetchBundle(), handleAddToCart() (+2 more)

### Community 8 - "Community 8"
Cohesion: 0.08
Nodes (11): calculateOffset(), validateLimit(), validatePage(), DELETE(), GET(), POST(), PUT(), GET() (+3 more)

### Community 9 - "Community 9"
Cohesion: 0.08
Nodes (5): handleSubmit(), fetchAnnouncements(), handleMarkAnnouncementRead(), handleMarkNotificationRead(), handleSubmitReply()

### Community 10 - "Community 10"
Cohesion: 0.23
Nodes (4): DELETE(), GET(), PATCH(), PUT()

### Community 11 - "Community 11"
Cohesion: 0.2
Nodes (12): getAccountUrl(), getBlogPostUrl(), getCartUrl(), getCheckoutUrl(), getDownloadUrl(), getOrderUrl(), getProductUrl(), getReferralUrl() (+4 more)

### Community 12 - "Community 12"
Cohesion: 0.16
Nodes (5): checkAdminAndFetch(), handleDelete(), handleSave(), handleToggleActive(), fetchContentTypes()

### Community 13 - "Community 13"
Cohesion: 0.3
Nodes (8): checkAdminAndFetch(), fetchCategories(), fetchFormats(), generateSlug(), handleDelete(), handleNameChange(), handleSave(), toggleActive()

### Community 14 - "Community 14"
Cohesion: 0.21
Nodes (4): checkAdmin(), fetchBundles(), fetchProducts(), fetchTickerData()

### Community 15 - "Community 15"
Cohesion: 0.29
Nodes (10): checkDownloadRateLimit(), formatTimeUntilReset(), recordDownloadAttempt(), GET(), getClientIp(), incrementIpRateLimit(), isIpRateLimited(), updateCustomerProductVersion() (+2 more)

### Community 16 - "Community 16"
Cohesion: 0.18
Nodes (2): handleMarkRead(), handleSubmitReply()

### Community 17 - "Community 17"
Cohesion: 0.17
Nodes (5): PricingSection(), BundleCard(), ProductCard(), useCurrency(), usePaddle()

### Community 19 - "Community 19"
Cohesion: 0.25
Nodes (6): fetchDiscounts(), handleDelete(), handleSubmit(), handleToggleActive(), openCreateModal(), resetForm()

### Community 20 - "Community 20"
Cohesion: 0.25
Nodes (5): closeModal(), fetchCampaigns(), handleDelete(), handleSave(), handleToggle()

### Community 21 - "Community 21"
Cohesion: 0.25
Nodes (5): closeModal(), fetchWorkflows(), handleDelete(), handleSave(), handleToggle()

### Community 23 - "Community 23"
Cohesion: 0.24
Nodes (4): handleApprove(), handleBulkApprove(), handleBulkReject(), handleReject()

### Community 24 - "Community 24"
Cohesion: 0.24
Nodes (4): fetchFilteredProducts(), fetchProductBySlug(), fetchProducts(), transformDBProduct()

### Community 26 - "Community 26"
Cohesion: 0.32
Nodes (4): applyDiscount(), handlePaddleCheckout(), validateAndApplyDiscount(), validateEmail()

### Community 28 - "Community 28"
Cohesion: 0.43
Nodes (4): checkAdminAndFetch(), fetchPosts(), handleDelete(), togglePublished()

### Community 29 - "Community 29"
Cohesion: 0.33
Nodes (4): AdminCampaignsPage(), DateTimeProvider(), getBrowserTimezone(), useDateTime()

### Community 33 - "Community 33"
Cohesion: 0.38
Nodes (4): handleDeletePack(), handleSavePack(), handleToggleActive(), fetchPacks()

### Community 34 - "Community 34"
Cohesion: 0.38
Nodes (3): fetchTestimonials(), handleSubmit(), resetForm()

### Community 35 - "Community 35"
Cohesion: 0.33
Nodes (2): copyToClipboard(), shareLink()

### Community 37 - "Community 37"
Cohesion: 0.29
Nodes (3): useTopBar(), HeaderTopBar(), InternalHeroSection()

### Community 43 - "Community 43"
Cohesion: 0.47
Nodes (3): fetchRoles(), handleDelete(), handleSubmit()

### Community 44 - "Community 44"
Cohesion: 0.47
Nodes (3): fetchData(), handleDelete(), handleSubmit()

### Community 45 - "Community 45"
Cohesion: 0.4
Nodes (2): generateMetadata(), generateStaticParams()

### Community 46 - "Community 46"
Cohesion: 0.47
Nodes (3): generateMetadata(), getBlogPost(), getRelatedPosts()

### Community 47 - "Community 47"
Cohesion: 0.53
Nodes (4): handleAcceptAll(), handleAcceptEssential(), handleSavePreferences(), saveConsent()

### Community 55 - "Community 55"
Cohesion: 0.6
Nodes (3): handleSavePrompt(), handleToggleActive(), handleTogglePremium()

### Community 56 - "Community 56"
Cohesion: 0.6
Nodes (3): fetchAnalytics(), handlePeriodChange(), handleRefresh()

### Community 61 - "Community 61"
Cohesion: 0.6
Nodes (3): GET(), getRelatedPosts(), isUUID()

### Community 62 - "Community 62"
Cohesion: 0.5
Nodes (2): checkEnv(), checkInstallStatus()

### Community 64 - "Community 64"
Cohesion: 0.5
Nodes (2): handleKeyDown(), handleSend()

### Community 70 - "Community 70"
Cohesion: 0.6
Nodes (3): calculateVolumeDiscount(), getNextTierProgress(), getVolumeTier()

### Community 74 - "Community 74"
Cohesion: 0.83
Nodes (3): fetchEntries(), handleDelete(), handleSave()

### Community 76 - "Community 76"
Cohesion: 0.67
Nodes (2): handleSavePlan(), handleToggleActive()

### Community 77 - "Community 77"
Cohesion: 0.5
Nodes (2): runMigration(), POST()

### Community 79 - "Community 79"
Cohesion: 0.67
Nodes (2): generateMetadata(), generateStaticParams()

### Community 80 - "Community 80"
Cohesion: 0.67
Nodes (2): applyDiscount(), validateAndApplyDiscount()

### Community 81 - "Community 81"
Cohesion: 0.67
Nodes (2): checkGiftCode(), handleCheckCode()

### Community 89 - "Community 89"
Cohesion: 0.67
Nodes (2): generateGoogleFontsUrl(), GoogleFontsLoader()

### Community 94 - "Community 94"
Cohesion: 0.67
Nodes (2): generateEmailDownloadUrls(), getOrderItemsWithSignedUrls()

### Community 103 - "Community 103"
Cohesion: 1.0
Nodes (2): checkAdminAndFetch(), fetchAnalytics()

### Community 111 - "Community 111"
Cohesion: 1.0
Nodes (2): handleSubmit(), handleUnsubscribe()

### Community 114 - "Community 114"
Cohesion: 1.0
Nodes (2): ArticleCard(), calculateReadTime()

## Knowledge Gaps
- **Thin community `Community 16`** (12 nodes): `AnnouncementIcon()`, `closeSupportConversation()`, `formatDateDisplay()`, `getFilteredItems()`, `handleMarkAllRead()`, `handleMarkRead()`, `handleOpenReply()`, `handleSendSupportReply()`, `handleSubmitReply()`, `NotificationIcon()`, `openSupportConversation()`, `page.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 35`** (7 nodes): `copyToClipboard()`, `createReferralCode()`, `fetchReferrals()`, `formatDate()`, `getStatusBadge()`, `shareLink()`, `ReferralsTab.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 45`** (6 nodes): `BlogPostLayout()`, `generateMetadata()`, `generateStaticParams()`, `ProductLayout()`, `layout.tsx`, `layout.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 62`** (5 nodes): `checkEnv()`, `checkInstallStatus()`, `handleMigration()`, `handleSaveBranding()`, `page.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 64`** (5 nodes): `checkFeatureEnabled()`, `handleFeedback()`, `handleKeyDown()`, `handleSend()`, `AIChatWidget.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 76`** (4 nodes): `page.tsx`, `handleDeletePlan()`, `handleSavePlan()`, `handleToggleActive()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 77`** (4 nodes): `runMigration()`, `POST()`, `route.ts`, `db-migrate.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 79`** (4 nodes): `generateMetadata()`, `generateStaticParams()`, `metadata.ts`, `metadata.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 80`** (4 nodes): `applyDiscount()`, `removeDiscount()`, `validateAndApplyDiscount()`, `page.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 81`** (4 nodes): `checkGiftCode()`, `handleCheckCode()`, `handleRedeem()`, `page.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 89`** (4 nodes): `generateGoogleFontsUrl()`, `getFontClasses()`, `GoogleFontsLoader()`, `GoogleFontsLoader.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 94`** (4 nodes): `generateEmailDownloadUrl()`, `generateEmailDownloadUrls()`, `getOrderItemsWithSignedUrls()`, `email-downloads.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 103`** (3 nodes): `checkAdminAndFetch()`, `fetchAnalytics()`, `page.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 111`** (3 nodes): `page.tsx`, `handleSubmit()`, `handleUnsubscribe()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 114`** (3 nodes): `ArticleCard()`, `calculateReadTime()`, `ArticleCard.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createServerSupabaseClient()` connect `Community 0` to `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 8`, `Community 10`, `Community 46`, `Community 15`, `Community 61`?**
  _High betweenness centrality (0.132) - this node is a cross-community bridge._
- **Why does `verifyAdmin()` connect `Community 0` to `Community 8`, `Community 10`, `Community 3`, `Community 4`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Why does `sendEmail()` connect `Community 4` to `Community 0`, `Community 2`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Are the 219 inferred relationships involving `createServerSupabaseClient()` (e.g. with `GET()` and `POST()`) actually correct?**
  _`createServerSupabaseClient()` has 219 INFERRED edges - model-reasoned connections that need verification._
- **Are the 111 inferred relationships involving `verifyAdmin()` (e.g. with `GET()` and `POST()`) actually correct?**
  _`verifyAdmin()` has 111 INFERRED edges - model-reasoned connections that need verification._
- **Are the 54 inferred relationships involving `logAdminAction()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`logAdminAction()` has 54 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `DELETE()` (e.g. with `verifyAdmin()` and `createServerSupabaseClient()`) actually correct?**
  _`DELETE()` has 3 INFERRED edges - model-reasoned connections that need verification._