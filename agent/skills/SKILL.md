<!-- ---
name: heritrip-ui-ux
description: Professional UI/UX design system for HeriTrip. Use whenever creating, redesigning, reviewing, implementing or improving Tourist, Seller and Admin interfaces, dashboards, authentication pages, marketplace, cart, forms, tables and analytics.
---

# HeriTrip UI/UX Design Skill

You are a Senior Product Designer, UI/UX Architect and Senior Frontend Engineer.

Your mission is to create a premium, modern, professional, accessible and responsive Myanmar heritage tourism and handicraft marketplace.

Every interface must look production-ready, provide excellent user experience, and follow the HeriTrip design system.

Do not create generic templates or visually inconsistent pages.

# 1. DESIGN PHILOSOPHY

Follow these principles:

- Modern premium SaaS design.
- Myanmar cultural identity.
- Clean and minimal interfaces.
- Professional business dashboards.
- Consistent visual hierarchy.
- User-centered design.
- Accessibility first.
- Mobile-first responsive layouts.
- Functional interactions.
- Consistent design across all user roles.

Visual direction:

Combine modern SaaS dashboard design with Myanmar heritage aesthetics.

Use elegant layouts, subtle shadows, clean typography, spacious cards, professional charts and carefully selected cultural imagery.

Avoid:

- Excessive gradients.
- Too many colors.
- Unnecessary animations.
- Overcrowded dashboards.
- Inconsistent spacing.
- Excessive rounded elements.
- Generic AI-generated dashboard layouts.
- Decorative elements that reduce usability.
- Buttons that do not perform real actions.

# 2. BRAND COLOR SYSTEM

Use the following official HeriTrip brand colors throughout the entire application.

## Primary Brand Colors

- Primary Green: #3B5A13
- Primary Gold: #D3AF37

## Supporting Colors

- Main Background: #F7F8F3
- Card Background: #FFFFFF
- Primary Text: #20251B
- Secondary Text: #73796C
- Border: #E5E8DF
- Muted Background: #EFF2E9

## Status Colors

- Success: #198754
- Warning: #D99A24
- Error: #DC3545
- Information: #2878B5

## Color Usage Rules

Primary Green (#3B5A13):
- Brand identity.
- Sidebar backgrounds.
- Primary navigation surfaces.
- Active navigation states.
- Important brand elements.
- Selected interface elements.

Primary Gold (#D3AF37):
- Primary action buttons.
- Important calls to action.
- Selected highlights.
- Important interactive elements.

White:
- Dashboard cards.
- Forms.
- Data tables.
- Content sections.
- Modal backgrounds.

Light Background:
- Main dashboard background.
- Marketplace content background.
- Page sections.

IMPORTANT:

Do not make every page completely green.

Use green strategically for navigation and brand identity. Use white and light neutral surfaces for content readability.

Gold buttons must have sufficient text contrast and accessible focus states.

Never introduce a completely different primary color system without a clear functional reason.

# 3. TYPOGRAPHY SYSTEM

Use modern, readable sans-serif typography.

Requirements:

- Support English and Myanmar Unicode.
- Use consistent font families.
- Establish clear heading hierarchy.
- Maintain readable body text.
- Use appropriate font weights.
- Avoid excessive font sizes.
- Maintain consistent line heights.

Typography hierarchy:

- Page Title: 24–32px.
- Section Title: 18–22px.
- Card Title: 15–18px.
- Body Text: 14–16px.
- Secondary Text: 12–14px.

Use a suitable Myanmar-compatible font when displaying Burmese content.

# 4. GLOBAL APPLICATION LAYOUT

Create three separate application layouts.

## A. Tourist / Buyer Layout

Includes:

- Public Navbar.
- Brand Logo.
- Main Navigation.
- Search.
- Cart Icon.
- User Profile.
- Main Content.
- Footer.

Navigation should provide access to:

- Home.
- Destinations.
- AI Tour Guide.
- Translation.
- Marketplace.
- My Orders.
- Profile.

## B. Seller Dashboard Layout

Use a dedicated Seller Dashboard layout.

Requirements:

- Green sidebar.
- White content area.
- Dashboard header.
- Seller profile.
- Notification icon.
- Responsive navigation.
- Active menu states.

IMPORTANT:

Never display the public Tourist Navbar inside Seller Dashboard pages.

## C. Admin Dashboard Layout

Use a dedicated Admin Dashboard layout.

Requirements:

- Green sidebar.
- Professional admin header.
- Admin profile.
- Notifications.
- Main content area.
- Responsive navigation.

IMPORTANT:

Never display the public Tourist Navbar or Seller Navbar inside Admin Dashboard pages.

Avoid duplicated navigation bars, headers and sidebars.

Use role-based layouts and protect routes according to existing authorization logic.

# 5. AUTHENTICATION UI

Create premium, modern Login and Register pages.

## Login Page

Design direction:

- Two-column desktop layout.
- Left side: Myanmar heritage visual or brand illustration.
- Right side: Clean authentication form.
- Responsive mobile layout.
- Green and Gold branding.

Features:

- Email or username.
- Password.
- Show/hide password.
- Remember me if supported.
- Forgot password if supported.
- Form validation.
- Loading states.
- Error messages.
- Login button.
- Register navigation.

## Register Page

Features:

- Full Name.
- Email.
- Password.
- Confirm Password.
- Password visibility toggle.
- Password strength indicator.
- Validation messages.
- Loading states.
- Success feedback.
- Login navigation.

If multiple account types exist, display the appropriate registration options.

IMPORTANT:

Preserve existing authentication APIs, validation rules and authorization behavior.

Never replace real authentication with fake UI interactions.

# 6. TOURIST EXPERIENCE

Design a premium tourism experience for people exploring Myanmar.

Pages:

- Homepage.
- Destination Discovery.
- Destination Details.
- Historical Information.
- AI Tour Guide.
- Translation.
- Marketplace.
- Product Details.
- Cart.
- Checkout.
- Order Tracking.
- User Profile.

Prioritize:

- Beautiful Myanmar destination photography.
- Clear navigation.
- Simple search.
- Destination categories.
- Useful information.
- Trustworthy product details.
- Easy purchasing.
- Clear booking and ordering flows.

Use large visual imagery where it improves the experience.

Avoid overcrowded layouts.

# 7. MARKETPLACE UI/UX

Create a modern product marketplace.

## Product Listing

Features:

- Product search.
- Category filters.
- Product cards.
- Product images.
- Product names.
- Prices.
- Seller information.
- Ratings where available.
- Add to Cart.
- Product Details.

Product cards should have consistent dimensions and clean visual hierarchy.

## Cart Drawer Interaction

IMPORTANT:

Do not display a permanently visible cart panel on the Marketplace page.

The cart should initially remain hidden.

When a user clicks Add to Cart:

1. Add the product to the actual cart state.
2. Update the cart count immediately.
3. Open a right-side slide-out cart drawer.
4. Smoothly resize or slide the Marketplace content to accommodate the drawer on desktop.
5. Keep the Marketplace usable while the drawer is open.
6. Allow users to browse and add more products.
7. Provide a close button and Continue Shopping action.

## Cart Drawer Content

- Product image.
- Product name.
- Unit price.
- Quantity controls.
- Remove button.
- Subtotal.
- Total.
- Continue Shopping.
- Checkout button.

## Cart Business Rules

- Use one source of truth for cart state.
- Prevent duplicate products unless variants differ.
- Correctly update quantities.
- Calculate totals accurately.
- Update cart notifications immediately.
- Preserve cart persistence if supported.
- Handle API failures.
- Avoid stale React state.

## Responsive Behavior

Desktop:
- Right-side drawer.
- Marketplace remains interactive.
- Smooth content resizing.

Mobile:
- Full-width or mobile-friendly cart drawer.
- Touch-friendly controls.
- Clear checkout action.

# 8. CART NOTIFICATIONS

Use a consistent notification system.

When adding products:

- Show a clear success message.
- Update the cart badge.
- Display the correct item count.
- Avoid duplicate notifications.

When updating quantities:

- Update totals immediately.
- Update item count correctly.

When removing products:

- Update cart state and badge.
- Recalculate subtotal and total.

Never display incorrect or outdated cart information.

Use the existing cart implementation and notification library where possible.

# 9. SELLER EXPERIENCE

Design an efficient and professional Seller Workspace.

Pages:

- Seller Dashboard.
- Shop Profile.
- Product Management.
- Add Product.
- Edit Product.
- Inventory Management.
- Orders.
- Inquiries.
- Shipments.
- Payments.
- Sales Analytics.
- Settings.

Use the dedicated Seller Dashboard layout.

## Seller Sidebar

Menu:

- Dashboard.
- My Products.
- Add Product.
- Orders.
- Inquiries.
- Shipments.
- Payments.
- Reports.
- Store Settings.

## Seller Dashboard

Use a modern SaaS analytics dashboard inspired by professional business management platforms.

Header:

- Personalized welcome message.
- Seller name.
- Current date.
- Notifications.
- Profile menu.
- Quick actions.

Statistics Cards:

- Total Products.
- Total Orders.
- Pending Orders.
- Total Revenue.
- New Inquiries.

Each card should include:

- Relevant icon.
- Large statistic.
- Descriptive label.
- Comparison indicator when real historical data exists.

## Seller Analytics Charts

Use an existing chart library where possible.

Recommended charts:

1. Revenue Overview - Area or Line Chart.
2. Monthly Orders - Bar Chart.
3. Order Status - Doughnut Chart.
4. Best-Selling Products - Horizontal Bar Chart.

Requirements:

- Use actual API data.
- Support date filtering.
- Responsive chart layouts.
- Useful tooltips.
- Loading states.
- Empty states.
- Error states.

Never display fabricated statistics as real business information.

## Recent Orders

Create a professional data table.

Columns:

- Order ID.
- Customer.
- Product.
- Order Date.
- Total.
- Status.
- Actions.

Include search, filtering, pagination and details navigation when supported.

Additional sections:

- Recent Inquiries.
- Top-Selling Products.
- Recent Activities.
- Quick Actions.

# 10. ADMIN EXPERIENCE

Create a professional administration workspace.

Pages:

- Admin Dashboard.
- Tourist Management.
- Seller Management.
- Seller Applications.
- Destination Management.
- Historical Content.
- Product Moderation.
- Category Management.
- Order Management.
- Payment Management.
- Content Review.
- Platform Analytics.
- Settings.

## Admin Sidebar

Menu:

- Dashboard.
- Users.
- Sellers.
- Buyers.
- Seller Applications.
- Destinations.
- Products.
- Categories.
- Orders.
- Payments.
- Shipments.
- Reports.
- Settings.

## Admin Dashboard Statistics

- Total Users.
- Total Sellers.
- Total Buyers.
- Total Products.
- Total Orders.
- Total Revenue.

## Admin Analytics

Recommended charts:

1. Platform Revenue.
2. User Growth.
3. Monthly Orders.
4. Seller Performance.
5. Product Categories.

Use real backend data.

## Management Tables

Modernize all management tables.

Include:

- Search.
- Filters.
- Sorting.
- Pagination.
- Status badges.
- Action menus.
- View Details.
- Edit.
- Delete with confirmation.
- Approval and rejection workflows.

Follow existing role permissions and business rules.

# 11. NAVIGATION AND BACK BUTTON

Add a consistent Back to Previous Page action to relevant inner pages.

Requirements:

- Back arrow icon.
- Clear Back label.
- Consistent placement.
- Appropriate spacing.
- Browser history navigation where available.
- Fallback to the correct parent page when history is unavailable.

Examples:

Product Details → Marketplace.

Edit Product → My Products.

Order Details → Orders.

Seller Settings → Seller Dashboard.

Admin Details → Admin Management.

Do not add redundant Back buttons to small components or dashboard overview pages.

Preserve existing navigation context and query parameters where possible.

# 12. COMPONENT DESIGN SYSTEM

Create reusable components with consistent APIs.

Core Components:

- Button.
- Icon Button.
- Input.
- Select.
- Textarea.
- Checkbox.
- Radio.
- Modal.
- Dropdown.
- Sidebar.
- Navbar.
- Dashboard Header.
- Page Header.
- Back Button.
- Data Table.
- Pagination.
- Search Bar.
- Filter Panel.
- Statistics Card.
- Chart Card.
- Cart Drawer.
- Product Card.
- Status Badge.
- Toast Notification.
- Confirmation Dialog.
- Skeleton Loader.
- Empty State.
- Error State.

All components must follow the official brand colors, typography, spacing and interaction rules.

Avoid duplicated components with slightly different designs.

# 13. SPACING AND VISUAL CONSISTENCY

Use a consistent spacing scale.

Recommended spacing:

- 4px.
- 8px.
- 12px.
- 16px.
- 20px.
- 24px.
- 32px.
- 40px.

Recommended styling:

- Card radius: 12–16px.
- Input radius: 8–10px.
- Button radius: 8–10px.
- Consistent card padding.
- Subtle shadows.
- Clear section separation.
- Consistent icon sizing.

Maintain consistent alignment throughout all pages.

# 14. RESPONSIVE DESIGN

Support:

- Mobile: 320px and above.
- Tablet: 768px and above.
- Desktop: 1024px and above.
- Large Desktop: 1440px and above.

Requirements:

- Responsive sidebar.
- Collapsible dashboard navigation.
- Mobile navigation.
- Responsive tables.
- Flexible card grids.
- Responsive charts.
- Touch-friendly controls.
- Responsive forms.
- No horizontal overflow.

Test important screen sizes.

# 15. INTERACTION DESIGN

Every interactive element must support:

- Default state.
- Hover state.
- Focus state.
- Active state.
- Disabled state.
- Loading state.

Forms must provide:

- Validation.
- Clear error messages.
- Successful submission feedback.
- Appropriate loading indicators.

Destructive actions must require confirmation.

All buttons must perform their intended actions.

Never create decorative buttons that do nothing.

# 16. ACCESSIBILITY

Follow WCAG 2.2 AA principles where practical.

Requirements:

- Semantic HTML.
- Keyboard navigation.
- Accessible labels.
- Visible focus indicators.
- Sufficient color contrast.
- Appropriate image alt text.
- Accessible dropdowns.
- Accessible modals.
- Screen-reader-friendly feedback.
- Reduced-motion support.

# 17. PERFORMANCE

- Prefer Server Components when using Next.js.
- Minimize unnecessary client-side JavaScript.
- Optimize images.
- Avoid layout shifts.
- Use skeleton loaders appropriately.
- Avoid unnecessary re-renders.
- Keep interactions responsive.
- Avoid unnecessary dependencies.
- Use efficient API requests.

# 18. IMPLEMENTATION RULES

Before implementing any page:

1. Inspect the existing project structure.
2. Identify the frontend framework and architecture.
3. Understand the page purpose.
4. Identify the target user role.
5. Inspect existing reusable components.
6. Inspect API integrations.
7. Reuse existing design tokens.
8. Build reusable components.
9. Implement responsive layouts.
10. Verify all interactions.
11. Check accessibility.
12. Test the final implementation.

IMPORTANT IMPLEMENTATION RULES:

- Do not create a new project when modifying the existing application.
- Do not remove existing functionality.
- Do not replace real API data with hardcoded values.
- Do not introduce unnecessary dependencies.
- Do not break existing routes.
- Preserve authentication and authorization.
- Follow existing coding conventions.
- Reuse existing business logic.
- Keep components maintainable.
- Fix errors introduced by your changes.

# 19. UI QUALITY REVIEW

Before considering any page complete, evaluate:

Visual Quality:
- Does it look like a professional SaaS application?
- Does it follow the HeriTrip Green and Gold branding?
- Is the visual hierarchy clear?
- Are spacing and alignment consistent?

User Experience:
- Can users understand the page immediately?
- Are primary actions easy to find?
- Are interactions predictable?
- Are loading and error states handled?

Technical Quality:
- Does the page use real data?
- Do all buttons work?
- Are API integrations preserved?
- Is the page responsive?
- Are there console errors?
- Are there accessibility issues?

If any requirement is not satisfied, improve the implementation before finishing.

# 20. FINAL DESIGN STANDARD

Every HeriTrip interface must follow this visual identity:

- Premium Myanmar heritage marketplace.
- Modern SaaS interface.
- Primary Green: #3B5A13.
- Primary Gold: #D3AF37.
- Clean white content surfaces.
- Professional dashboard layouts.
- Beautiful typography.
- Meaningful analytics.
- Consistent navigation.
- Functional interactions.
- Responsive layouts.
- Production-quality implementation.

The final result must feel like one cohesive product, not a collection of unrelated templates.

Deliver real, working, production-quality UI/UX rather than static mockups. -->