# Graph Report - freecom-ai  (2026-06-15)

## Corpus Check
- 441 files · ~375,388 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1491 nodes · 1845 edges · 54 communities detected
- Extraction: 72% EXTRACTED · 28% INFERRED · 0% AMBIGUOUS · INFERRED: 511 edges (avg confidence: 0.8)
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
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 54|Community 54]]
- [[_COMMUNITY_Community 59|Community 59]]
- [[_COMMUNITY_Community 60|Community 60]]
- [[_COMMUNITY_Community 62|Community 62]]
- [[_COMMUNITY_Community 68|Community 68]]
- [[_COMMUNITY_Community 72|Community 72]]
- [[_COMMUNITY_Community 73|Community 73]]
- [[_COMMUNITY_Community 74|Community 74]]
- [[_COMMUNITY_Community 76|Community 76]]
- [[_COMMUNITY_Community 77|Community 77]]
- [[_COMMUNITY_Community 78|Community 78]]
- [[_COMMUNITY_Community 86|Community 86]]
- [[_COMMUNITY_Community 91|Community 91]]
- [[_COMMUNITY_Community 97|Community 97]]
- [[_COMMUNITY_Community 105|Community 105]]
- [[_COMMUNITY_Community 108|Community 108]]

## God Nodes (most connected - your core abstractions)
1. `createServerSupabaseClient()` - 202 edges
2. `verifyAdmin()` - 106 edges
3. `logAdminAction()` - 55 edges
4. `DELETE()` - 16 edges
5. `PUT()` - 16 edges
6. `GET()` - 15 edges
7. `GET()` - 14 edges
8. `fetchData()` - 14 edges
9. `RateLimitStore` - 13 edges
10. `sendEmail()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `POST()` --calls--> `createServerSupabaseClient()`  [INFERRED]
  src\app\api\notifications\route.ts → src\lib\supabase\server.ts
- `PUT()` --calls--> `createServerSupabaseClient()`  [INFERRED]
  src\app\api\notifications\route.ts → src\lib\supabase\server.ts
- `POST()` --calls--> `createServerSupabaseClient()`  [INFERRED]
  src\app\api\reviews\route.ts → src\lib\supabase\server.ts
- `consumeCredit()` --calls--> `createServerSupabaseClient()`  [INFERRED]
  src\lib\credits\credit-service.ts → src\lib\supabase\server.ts
- `adminAdjustCredits()` --calls--> `createServerSupabaseClient()`  [INFERRED]
  src\lib\credits\credit-service.ts → src\lib\supabase\server.ts

## Communities

### Community 0 - "Community 0"
Cohesion: 0.02
Nodes (158): GET(), logAdminAction(), addAdminEmail(), removeAdminEmail(), verifyAdmin(), GET(), PATCH(), POST() (+150 more)

### Community 1 - "Community 1"
Cohesion: 0.03
Nodes (44): handleBulkDownload(), cachedFetch(), clearAllCache(), getCacheStats(), getFromCache(), invalidateCache(), invalidateCachePattern(), setInCache() (+36 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (31): GET(), POST(), compareTiers(), getCreditsForTier(), isTierHigher(), addTopupCredits(), adminAdjustCredits(), cancelSubscriptionCredits() (+23 more)

### Community 3 - "Community 3"
Cohesion: 0.08
Nodes (28): GET(), getEmailSubject(), POST(), GET(), getChurnedSubscribers(), getInactiveSubscribers(), getNewSubscribers(), POST() (+20 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (7): checkAdminAndFetch(), getStatusColor(), handleAddTag(), handleImageUpload(), handleSave(), handleSubmit(), handleTagKeyDown()

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (16): handleAction(), deleteCategory(), handleCategoryDragEnd(), handleCategorySubmit(), handleDragEnd(), handleFaqSubmit(), resetCategoryForm(), resetFaqForm() (+8 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (10): checkAdminAndFetch(), handleAddTag(), handleImageUpload(), handleNameChange(), handleSubmit(), handleTagKeyDown(), fetchBundle(), handleAddToCart() (+2 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (21): fetchData(), handleStatusChange(), calculateBestSellingProducts(), calculateConversionFunnel(), calculateCustomerMetrics(), calculateRevenueByPeriod(), calculateSubscriberMetrics(), calculateUnderperformingProducts() (+13 more)

### Community 8 - "Community 8"
Cohesion: 0.1
Nodes (18): GET(), GET(), POST(), isDevelopment(), logEnvValidation(), validateEnv(), GET(), bulkRecalculateSegments() (+10 more)

### Community 9 - "Community 9"
Cohesion: 0.08
Nodes (11): calculateOffset(), validateLimit(), validatePage(), DELETE(), GET(), POST(), PUT(), GET() (+3 more)

### Community 10 - "Community 10"
Cohesion: 0.08
Nodes (5): handleSubmit(), fetchAnnouncements(), handleMarkAnnouncementRead(), handleMarkNotificationRead(), handleSubmitReply()

### Community 11 - "Community 11"
Cohesion: 0.2
Nodes (12): getAccountUrl(), getBlogPostUrl(), getCartUrl(), getCheckoutUrl(), getDownloadUrl(), getOrderUrl(), getProductUrl(), getReferralUrl() (+4 more)

### Community 12 - "Community 12"
Cohesion: 0.18
Nodes (1): ZernioSocialProvider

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

### Community 18 - "Community 18"
Cohesion: 0.25
Nodes (6): fetchDiscounts(), handleDelete(), handleSubmit(), handleToggleActive(), openCreateModal(), resetForm()

### Community 19 - "Community 19"
Cohesion: 0.25
Nodes (5): closeModal(), fetchCampaigns(), handleDelete(), handleSave(), handleToggle()

### Community 20 - "Community 20"
Cohesion: 0.25
Nodes (5): closeModal(), fetchWorkflows(), handleDelete(), handleSave(), handleToggle()

### Community 22 - "Community 22"
Cohesion: 0.27
Nodes (1): AgentNotifier

### Community 23 - "Community 23"
Cohesion: 0.24
Nodes (4): handleApprove(), handleBulkApprove(), handleBulkReject(), handleReject()

### Community 24 - "Community 24"
Cohesion: 0.27
Nodes (1): Guardian

### Community 25 - "Community 25"
Cohesion: 0.24
Nodes (4): fetchFilteredProducts(), fetchProductBySlug(), fetchProducts(), transformDBProduct()

### Community 28 - "Community 28"
Cohesion: 0.22
Nodes (1): ComposioToolProvider

### Community 29 - "Community 29"
Cohesion: 0.32
Nodes (4): applyDiscount(), handlePaddleCheckout(), validateAndApplyDiscount(), validateEmail()

### Community 30 - "Community 30"
Cohesion: 0.32
Nodes (1): OpenRouterClient

### Community 31 - "Community 31"
Cohesion: 0.43
Nodes (4): checkAdminAndFetch(), fetchPosts(), handleDelete(), togglePublished()

### Community 32 - "Community 32"
Cohesion: 0.33
Nodes (4): AdminCampaignsPage(), DateTimeProvider(), getBrowserTimezone(), useDateTime()

### Community 36 - "Community 36"
Cohesion: 0.38
Nodes (3): fetchTestimonials(), handleSubmit(), resetForm()

### Community 37 - "Community 37"
Cohesion: 0.33
Nodes (2): copyToClipboard(), shareLink()

### Community 39 - "Community 39"
Cohesion: 0.29
Nodes (3): useTopBar(), HeaderTopBar(), InternalHeroSection()

### Community 44 - "Community 44"
Cohesion: 0.47
Nodes (3): fetchRoles(), handleDelete(), handleSubmit()

### Community 45 - "Community 45"
Cohesion: 0.47
Nodes (3): fetchData(), handleDelete(), handleSubmit()

### Community 46 - "Community 46"
Cohesion: 0.47
Nodes (3): generateMetadata(), getBlogPost(), getRelatedPosts()

### Community 47 - "Community 47"
Cohesion: 0.4
Nodes (2): generateMetadata(), generateStaticParams()

### Community 48 - "Community 48"
Cohesion: 0.53
Nodes (4): handleAcceptAll(), handleAcceptEssential(), handleSavePreferences(), saveConsent()

### Community 54 - "Community 54"
Cohesion: 0.6
Nodes (3): fetchAnalytics(), handlePeriodChange(), handleRefresh()

### Community 59 - "Community 59"
Cohesion: 0.6
Nodes (3): GET(), getRelatedPosts(), isUUID()

### Community 60 - "Community 60"
Cohesion: 0.5
Nodes (2): checkEnv(), checkInstallStatus()

### Community 62 - "Community 62"
Cohesion: 0.5
Nodes (2): handleKeyDown(), handleSend()

### Community 68 - "Community 68"
Cohesion: 0.6
Nodes (3): calculateVolumeDiscount(), getNextTierProgress(), getVolumeTier()

### Community 72 - "Community 72"
Cohesion: 0.67
Nodes (2): handleSavePlan(), handleToggleActive()

### Community 73 - "Community 73"
Cohesion: 0.67
Nodes (2): handleSavePack(), handleToggleActive()

### Community 74 - "Community 74"
Cohesion: 0.5
Nodes (2): runMigration(), POST()

### Community 76 - "Community 76"
Cohesion: 0.67
Nodes (2): generateMetadata(), generateStaticParams()

### Community 77 - "Community 77"
Cohesion: 0.67
Nodes (2): applyDiscount(), validateAndApplyDiscount()

### Community 78 - "Community 78"
Cohesion: 0.67
Nodes (2): checkGiftCode(), handleCheckCode()

### Community 86 - "Community 86"
Cohesion: 0.67
Nodes (2): generateGoogleFontsUrl(), GoogleFontsLoader()

### Community 91 - "Community 91"
Cohesion: 0.67
Nodes (2): generateEmailDownloadUrls(), getOrderItemsWithSignedUrls()

### Community 97 - "Community 97"
Cohesion: 1.0
Nodes (2): checkAdminAndFetch(), fetchAnalytics()

### Community 105 - "Community 105"
Cohesion: 1.0
Nodes (2): handleSubmit(), handleUnsubscribe()

### Community 108 - "Community 108"
Cohesion: 1.0
Nodes (2): ArticleCard(), calculateReadTime()

## Knowledge Gaps
- **Thin community `Community 12`** (14 nodes): `getZernioProvider()`, `ZernioSocialProvider`, `.connectPlatform()`, `.constructor()`, `.createDraft()`, `.createPost()`, `.createProfile()`, `.deletePost()`, `.getAnalytics()`, `.listAccounts()`, `.listPosts()`, `.listProfiles()`, `.request()`, `zernio.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 16`** (12 nodes): `AnnouncementIcon()`, `closeSupportConversation()`, `formatDateDisplay()`, `getFilteredItems()`, `handleMarkAllRead()`, `handleMarkRead()`, `handleOpenReply()`, `handleSendSupportReply()`, `handleSubmitReply()`, `NotificationIcon()`, `openSupportConversation()`, `page.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 22`** (11 nodes): `AgentNotifier`, `.approvalNeeded()`, `.budgetExceeded()`, `.budgetWarning()`, `.constructor()`, `.notifyMember()`, `.notifyTeam()`, `.sessionCompleted()`, `.sessionFailed()`, `getAgentNotifier()`, `notifications.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 24`** (10 nodes): `getGuardian()`, `Guardian`, `.auditLog()`, `.checkBudget()`, `.emergencyStop()`, `.isStateModifying()`, `.killSession()`, `.recordCost()`, `.shouldPause()`, `guardian.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 28`** (9 nodes): `ComposioToolProvider`, `.connectApp()`, `.constructor()`, `.execute()`, `.getToolsForAgent()`, `.listConnections()`, `.request()`, `getComposioProvider()`, `composio.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 30`** (8 nodes): `getOpenRouterClient()`, `OpenRouterClient`, `.chat()`, `.chatJSON()`, `.chatStream()`, `.constructor()`, `.estimateCost()`, `openrouter.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 37`** (7 nodes): `copyToClipboard()`, `createReferralCode()`, `fetchReferrals()`, `formatDate()`, `getStatusBadge()`, `shareLink()`, `ReferralsTab.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 47`** (6 nodes): `BlogPostLayout()`, `generateMetadata()`, `generateStaticParams()`, `ProductLayout()`, `layout.tsx`, `layout.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 60`** (5 nodes): `checkEnv()`, `checkInstallStatus()`, `handleMigration()`, `handleSaveBranding()`, `page.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 62`** (5 nodes): `checkFeatureEnabled()`, `handleFeedback()`, `handleKeyDown()`, `handleSend()`, `AIChatWidget.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 72`** (4 nodes): `page.tsx`, `handleDeletePlan()`, `handleSavePlan()`, `handleToggleActive()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 73`** (4 nodes): `handleDeletePack()`, `handleSavePack()`, `handleToggleActive()`, `page.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 74`** (4 nodes): `runMigration()`, `POST()`, `route.ts`, `db-migrate.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 76`** (4 nodes): `generateMetadata()`, `generateStaticParams()`, `metadata.ts`, `metadata.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 77`** (4 nodes): `applyDiscount()`, `removeDiscount()`, `validateAndApplyDiscount()`, `page.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 78`** (4 nodes): `checkGiftCode()`, `handleCheckCode()`, `handleRedeem()`, `page.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 86`** (4 nodes): `generateGoogleFontsUrl()`, `getFontClasses()`, `GoogleFontsLoader()`, `GoogleFontsLoader.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 91`** (4 nodes): `generateEmailDownloadUrl()`, `generateEmailDownloadUrls()`, `getOrderItemsWithSignedUrls()`, `email-downloads.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 97`** (3 nodes): `checkAdminAndFetch()`, `fetchAnalytics()`, `page.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 105`** (3 nodes): `page.tsx`, `handleSubmit()`, `handleUnsubscribe()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 108`** (3 nodes): `ArticleCard()`, `calculateReadTime()`, `ArticleCard.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createServerSupabaseClient()` connect `Community 0` to `Community 1`, `Community 2`, `Community 3`, `Community 7`, `Community 8`, `Community 9`, `Community 46`, `Community 15`, `Community 59`?**
  _High betweenness centrality (0.112) - this node is a cross-community bridge._
- **Why does `verifyAdmin()` connect `Community 0` to `Community 1`, `Community 2`, `Community 3`, `Community 7`, `Community 9`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Why does `POST()` connect `Community 3` to `Community 0`, `Community 1`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Are the 201 inferred relationships involving `createServerSupabaseClient()` (e.g. with `GET()` and `POST()`) actually correct?**
  _`createServerSupabaseClient()` has 201 INFERRED edges - model-reasoned connections that need verification._
- **Are the 105 inferred relationships involving `verifyAdmin()` (e.g. with `GET()` and `POST()`) actually correct?**
  _`verifyAdmin()` has 105 INFERRED edges - model-reasoned connections that need verification._
- **Are the 54 inferred relationships involving `logAdminAction()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`logAdminAction()` has 54 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `DELETE()` (e.g. with `verifyAdmin()` and `createServerSupabaseClient()`) actually correct?**
  _`DELETE()` has 3 INFERRED edges - model-reasoned connections that need verification._