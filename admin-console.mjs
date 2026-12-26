import { MODULES, RESOURCES, ACTIONS, VERSION } from "./dashboard-schema.mjs?v=event-charges";
import { dateRange, leones, eventStats, inRange, resourceSummary } from "./admin-insights.mjs";
const formatAccountAmount = (minor, currency) =>
  Number.isSafeInteger(minor) && ["SLE", "USD"].includes(currency)
    ? new Intl.NumberFormat("en-US", { style: "currency", currency }).format(minor / 100)
    : "Balance unavailable";
import {
  columnsFor,
  fieldLabel,
  readable,
  personFor,
  contactText,
  isPersonField,
  displayCell,
  recordTitle,
  activityLabel,
} from "./record-view.mjs?v=20261223-usd-activity";
export const escape = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const titleCase = (value) =>
  value
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/^./, (letter) => letter.toUpperCase());
const resourceNames = {
  users: "Customers",
  ultraAccessRequests: "Ultra requests",
  adminRoleAssignments: "Staff dashboard access",
  wallet: "Customer wallets",
  walletTransactions: "SLE transactions",
  usdTransactions: "USD transactions",
  walletTransfers: "Transfers",
  walletTopupTransactions: "Wallet funding",
  orders: "Payment requests",
  vouchers: "Vouchers",
  events: "Events",
  tickets: "Admission tickets",
  ticketListings: "Ticket resale",
  venueBookings: "Venue bookings",
  skillBookings: "Service bookings",
  hostSubscriptions: "Host subscriptions",
  platformPricing: "Plans and prices",
  monime_webhooks: "Provider notifications",
  webhook: "Processed payments",
  eventChats: "Event conversations",
  privateChats: "Private conversations",
  calls: "Calls",
};
const wordsForResource = (resource) =>
  resourceNames[resource] || titleCase(resource);
// This tab combines three server-projected sources under wallet activity access.
const resourceDefinition = name => name === "usdTransactions"
  ? { dateField: "timestamp", fields: ["status", "userId"], financial: true,
      notice: "USD funding, payment links, transfers, withdrawals and exchanges. Amounts show the wallet portion in dollars. Fees are separate." }
  : RESOURCES[name];
const monetary =
  /amount|price|fee|balance|revenue|deduction|budget|cost|expense/i;
export const formatValue = (key, value) => readable(key, value);
const badge = (value) => {
  const s = String(value || "unknown");
  return (
    '<span class="badge ' +
    (/active|completed|paid|published|approved|succeeded|used|confirmed/.test(s)
      ? "good"
      : /failed|suspended|cancel|reversed|rejected/.test(s)
        ? "bad"
        : /pending|processing|draft|held/.test(s)
          ? "warn"
          : "") +
    '">' +
    escape(readable("status", s)) +
    "</span>"
  );
};
const $ = (id) => document.getElementById(id);
const currentMonth = () => new Date().toISOString().slice(0, 7);
const dayDate = (day) =>
  currentMonth() + "-" + String(day).padStart(2, "0") + "T12:00:00.000Z";
export function previewData() {
  return {
    users: [
      {
        id: "demo-mariama",
        data: {
          displayName: "Mariama Kamara",
          username: "mariama",
          email: "m***@example.com",
          city: "Freetown",
          accountType: "paid",
          userPlan: "pro",
          verified: true,
          onboardingCompletedAt: dayDate(3),
          createdAt: dayDate(3),
          contentAccess: { publicPublishingLocked: false },
          walletBalance: 2400,
          walletHeldBalance: 120,
        },
      },
      {
        id: "demo-ibrahim",
        data: {
          displayName: "Ibrahim Sesay",
          username: "ibrahim",
          city: "Bo",
          userPlan: "basic",
          verified: false,
          onboardingCompletedAt: dayDate(5),
          createdAt: dayDate(5),
          walletBalance: 650,
        },
      },
    ],
    events: [
      {
        id: "lumley-sessions",
        data: {
          title: "Lumley Beach Sessions",
          hostId: "demo-mariama",
          dateTime: dayDate(18),
          category: "entertainment",
          location: "Lumley Beach, Freetown",
          status: "published",
          publicOrPrivate: "public",
          capacity: 300,
          ticketPrice: 120,
          ticketTiers: [
            { name: "Standard", price: 120, quantity: 300, sold: 182 },
          ],
          goingCount: 218,
          views: 1420,
          coHosts: [],
        },
      },
      {
        id: "bo-culture",
        data: {
          title: "Bo Culture Night",
          hostId: "demo-ibrahim",
          dateTime: dayDate(2),
          category: "community",
          location: "Bo City",
          status: "ended",
          publicOrPrivate: "public",
          capacity: 220,
          ticketPrice: 80,
          goingCount: 196,
          views: 840,
        },
      },
      {
        id: "business-forum",
        data: {
          title: "Business & Innovation Forum",
          hostId: "demo-mariama",
          dateTime: dayDate(24),
          category: "business",
          location: "Aberdeen, Freetown",
          status: "published",
          publicOrPrivate: "public",
          capacity: 150,
          ticketPrice: 250,
        },
      },
    ],
    walletTransactions: [
      {
        id: "demo-withdrawal",
        data: {
          userId: "demo-ibrahim",
          type: "withdrawal",
          amount: 56.65,
          grossAmount: 55,
          feeAmount: 1.65,
          netAmount: 55,
          status: "completed",
          timestamp: dayDate(5),
          audit: {
            platformFeeAmountMajor: 1.1,
            orangeProcessingFeeAmountMajor: 0.55,
            totalDeductionMajor: 56.65,
          },
          monime: { payout: { id: "po-example", status: "succeeded" } },
        },
      },
      {
        id: "demo-transfer",
        data: {
          userId: "demo-mariama",
          type: "transfer_out",
          amount: 204,
          grossAmount: 200,
          feeAmount: 4,
          netAmount: 200,
          status: "completed",
          timestamp: dayDate(4),
          transferId: "demo-transfer-1",
        },
      },
      {
        id: "demo-pending",
        data: {
          userId: "demo-ibrahim",
          type: "topup",
          amount: 500,
          status: "processing",
          timestamp: dayDate(3),
          orderId: "demo-order",
        },
      },
    ],
    wallet: [
      {
        id: "demo-mariama",
        data: {
          walletBalance: 2400,
          walletHeldBalance: 120,
          financialAccount: { accountId: "fac-example-user" },
          updatedAt: dayDate(5),
        },
      },
    ],
    tickets: [
      {
        id: "ticket-example",
        data: {
          eventId: "lumley-sessions",
          userId: "demo-ibrahim",
          status: "active",
          price: 120,
          createdAt: dayDate(5),
          totalPax: 1,
          usedPax: 0,
        },
      },
    ],
    venues: [
      {
        id: "venue-example",
        data: {
          name: "Aberdeen Conference Centre",
          ownerId: "demo-mariama",
          status: "approved",
          city: "Freetown",
          createdAt: dayDate(1),
          spaces: [
            {
              id: "hall-a",
              name: "Main Hall",
              capacity: 150,
              isAvailable: true,
              dailyPrice: 2500,
            },
          ],
        },
      },
    ],
    venueBookings: [
      {
        id: "venue-booking-example",
        data: {
          venueId: "venue-example",
          spaceId: "hall-a",
          requesterId: "demo-ibrahim",
          eventTitle: "Team Workshop",
          status: "accepted",
          totalPrice: 2500,
          startDateTime: dayDate(24),
          endDateTime: dayDate(25),
          requestedAt: dayDate(5),
        },
      },
    ],
    skillServices: [
      {
        id: "skill-example",
        data: {
          title: "Event Photography",
          providerId: "demo-mariama",
          providerName: "Mariama Kamara",
          category: "Photography",
          status: "active",
          serviceAreas: ["Freetown"],
          pricingTiers: [
            { id: "day", label: "Full day", price: 1500, billingUnit: "day" },
          ],
          createdAt: dayDate(1),
        },
      },
    ],
    skillBookings: [
      {
        id: "skill-booking-example",
        data: {
          skillId: "skill-example",
          skillTitle: "Event Photography",
          clientId: "demo-ibrahim",
          providerId: "demo-mariama",
          status: "confirmed",
          paymentStatus: "deposit_paid",
          totalAmount: 1500,
          depositAmount: 500,
          startDateTime: dayDate(18),
          requestedAt: dayDate(5),
        },
      },
    ],
    platformPricing: [
      {
        id: "pricing",
        data: {
          basicMonthlyPriceMajor: 59.99,
          proMonthlyPriceMajor: 249.99,
          businessMonthlyPriceMajor: 499,
          boostPricePerDayMajor: 50,
          adminVersion: 1,
        },
      },
    ],
    privateChats: [
      {
        id: "thread-example",
        data: {
          type: "private",
          participantIds: ["demo-mariama", "demo-ibrahim"],
          updatedAt: dayDate(5),
          unreadCount: { "demo-mariama": 2 },
        },
      },
    ],
    calls: [
      {
        id: "call-example",
        data: {
          callerId: "demo-mariama",
          calleeId: "demo-ibrahim",
          status: "ended",
          media: "audio",
          durationSec: 180,
          createdAt: dayDate(5),
        },
      },
    ],
    adminAuditLogs: [
      {
        id: "audit-example",
        data: {
          actor: "example-admin",
          action: "event.unpublish",
          target: "events/example",
          reason: "Organizer requested listing review",
          at: dayDate(5),
          correlationId: "example-correlation",
        },
      },
    ],
  };
}
export async function mountDashboard({
  forcePreview = false,
  fetcher = globalThis.fetch,
  authLoader,
} = {}) {
  // Fixture data is available only to the DOM test harness. Public URLs,
  // including old ?preview=1 bookmarks, always require real sign-in.
  const preview = forcePreview && globalThis.__HUBPAS_TEST__ === true;
  if (!preview && new URLSearchParams(location.search).has("preview"))
    globalThis.history?.replaceState(null, "", location.pathname + location.hash);
  const state = {
    module: "overview",
    resource: "users",
    session: null,
    user: null,
    auth: null,
    rows: [],
    cursor: null,
    previous: [],
    request: 0,
    treasury: null,
    treasuryStale: false,
    eventRows: [],
    eventDay: null,
    parent: null,
    nested: null,
    detail: null,
    pendingUltra: 0,
  };
  const examples = previewData();
  const examplePeople = (row) => ({
    ...row,
    people: Object.fromEntries(
      ["userId", "hostId", "clientId", "providerId", "fromUserId", "toUserId"]
        .map((key) => {
          const profile = examples.users.find(
            (user) => user.id === row.data[key],
          );
          return [
            key,
            profile
              ? {
                  name: profile.data.displayName || profile.data.name,
                  phone: profile.data.phone,
                  email: profile.data.email,
                }
              : null,
          ];
        })
        .filter(([, person]) => person),
    ),
  });
  $("login-form").onsubmit = (event) => event.preventDefault();
  const notice = (message, type = "") => {
    const node = $("notice");
    node.hidden = !message;
    node.className = "notice " + type;
    node.textContent = message;
  };
  const rangeParams = () => {
    const range = dateRange(
      $("period").value,
      new Date(),
      $("from").value,
      $("to").value,
    );
    const params = new URLSearchParams();
    if (range) {
      params.set("from", range.start.toISOString().slice(0, 10));
      params.set("to", new Date(+range.end - 1).toISOString().slice(0, 10));
    }
    $("period-label").textContent = range
      ? params.get("from") + " – " + params.get("to") + " · UTC"
      : "All dates · UTC";
    return params;
  };
  const demoApi = (path, params) => {
    if (path === "usd-transactions") return { rows: [], cursor: null };
    if (path === "user-summary") {
      const profile = examples.users.find((row) => row.id === params.get("id"));
      const transactions = examples.walletTransactions
        .filter(
          (row) =>
            row.data.userId === params.get("id") &&
            inRange(
              row.data.timestamp,
              params.get("from")
                ? {
                    start: new Date(params.get("from")),
                    end: new Date(
                      new Date(params.get("to")).getTime() + 86400000,
                    ),
                  }
                : null,
            ),
        )
        .map(examplePeople);
      return {
        profile,
        authStatus: "Active",
        financialAccess: true,
        transactions,
        finance: {
          transactionCount: transactions.length,
          funding: 0,
          withdrawalPrincipal: 0,
          transferPrincipal: 0,
          recordsWithUnconfirmedStatus: 0,
        },
        tickets: { count: 0 },
        limited: false,
        errors: [],
        asOf: new Date().toISOString(),
        period: "Example selected period",
      };
    }
    const demoRange = params.get("from")
      ? {
          start: new Date(params.get("from")),
          end: new Date(new Date(params.get("to")).getTime() + 86400000),
        }
      : null;
    if (path === "session")
      return {
        uid: "preview",
        roles: ["analyst"],
        resources: Object.keys(RESOURCES),
        actions: [],
        version: VERSION,
        deploymentRevision: "example",
        appDeploymentStatus: "unverified",
      };
    if (path === "records") {
      const resource = RESOURCES[params.get("resource")];
      let rows = examples[params.get("resource")] || [];
      const term = params.get("search");
      if (!resource.fixedId && !(term && params.get("searchField") === "id"))
        rows = rows.filter((row) =>
          inRange(row.data[resource.dateField], demoRange),
        );
      if (term)
        rows = rows.filter((row) =>
          params.get("searchField") === "id"
            ? row.id === term
            : String(row.data[params.get("searchField")]) === term,
        );
      const status = params.get("status");
      if (status && status !== "all")
        rows = rows.filter((row) => row.data.status === status);
      const sort = params.get("sort") || "newest";
      if (sort !== "id")
        rows = rows.filter((row) => row.data[resource.dateField]).sort((a, b) => {
          const difference = new Date(a.data[resource.dateField]) - new Date(b.data[resource.dateField]);
          return (sort === "oldest" ? 1 : -1) * (difference || a.id.localeCompare(b.id));
        });
      else rows = rows.sort((a, b) => a.id.localeCompare(b.id));
      return {
        rows: rows.map(examplePeople),
        cursor: null,
        source: resource.collection,
        newSchema: resource.newSchema,
        metadataOnly: resource.privateMetadata,
      };
    }
    if (path === "record") {
      const row = (examples[params.get("resource")] || []).find(
        (row) => row.id === params.get("id"),
      );
      if (!row) throw new Error("No example detail for this record.");
      return { ...examplePeople(row), version: "example" };
    }
    if (path === "events-insights") {
      const rows = examples.events.filter((row) =>
        inRange(row.data.dateTime, demoRange),
      );
      return {
        rows,
        stats: eventStats(rows, new Date(), "dateTime"),
        limited: false,
        asOf: new Date().toISOString(),
      };
    }
    if (path === "resource-insights") {
      const name = params.get("resource"), resource = RESOURCES[name];
      const rows = (examples[name] || []).filter((row) =>
        resource.fixedId || inRange(row.data[resource.dateField], demoRange),
      );
      return {
        ...resourceSummary(rows, name, resource.dateField, rows.length, false),
        verifiedTotal: name === "users" ? rows.filter((row) => row.data.verified === true).length : null,
        exact: true,
        errors: [],
        asOf: new Date().toISOString(),
      };
    }
    if (path === "overview")
      return {
        cards: [
          {
            label: "New registrations",
            value: 248,
            definition: "Illustrative registrations in selected period.",
          },
          {
            label: "Verified registrations",
            value: 58,
            definition: "Example verified registrations.",
          },
          {
            label: "Events",
            value: 23,
            definition: "Example events in period.",
          },
          {
            label: "Tickets issued",
            value: 1248,
            definition: "Example active/used ticket records.",
          },
          {
            label: "Redeemed tickets",
            value: 846,
            definition: "Example used tickets.",
          },
          {
            label: "Venue / skill bookings",
            value: 72,
            definition: "Example booking requests.",
          },
        ],
        finance: {
          funding: 18520,
          withdrawalPrincipal: 8540,
          transferPrincipal: 6400,
          subscriptionIncome: 4280,
          boostIncome: 1750,
          referralExpenses: 360,
          pending: 6,
          failed: 2,
          staleProcessing: 1,
        },
        errors: [],
        coverage:
          "Example figures only. Sign in to connect the authenticated backend.",
        limited: false,
        asOf: new Date().toISOString(),
        definitions: { finance: "Example data; not financial reporting." },
      };
    if (path === "treasury")
      return {
        ledger: {
          balanceMajor: 48520,
          currency: "SLE",
          path: "platform/treasury",
        },
        provider: {
          availableMajor: 47280,
          availableMinor: 4728000,
          currency: "SLE",
          verifiedAccountId: "fac-example-main",
          accountName: "Hubpas Example Main",
          uvan: "Example UVAN",
        },
        configuration: { references: [], warnings: [] },
        fetchedAt: new Date().toISOString(),
        example: true,
      };
    if (path === "accounts")
      return {
        accounts: [
          {
            id: "fac-example-main",
            name: "Hubpas Example Main",
            uvan: "Example UVAN",
            currency: "SLE",
          },
        ],
        notice: "Example selection only.",
      };
    if (path === "account")
      return {
        id: params.get("id"),
        name: "Hubpas Example Main",
        uvan: "Example UVAN",
        currency: "SLE",
        availableMajor: 47280,
        availableMinor: 4728000,
        verifiedAt: new Date().toISOString(),
        selectionOnly: true,
        environment: "example",
      };
    if (path === "health")
      return {
        adminApi: VERSION,
        revision: "example",
        appFunctions: "Live deployment not inspected.",
        firestoreEdition: "Unverified",
        features: { spaces: "App-local toggle", skills: "App-local toggle" },
        financialActions:
          "Financial corrections require an approved server reconciliation workflow.",
      };
    throw new Error("This workflow is not available in preview.");
  };
  const pendingReads = new Map();
  function api(path, params = new URLSearchParams(), method = "GET", body) {
    if (method !== "GET")
      return requestApi(path, params, method, body).then((value) => {
        pendingReads.clear();
        return value;
      });
    const query = new URLSearchParams(params);
    if (state.forceFresh) query.set("fresh", "1");
    query.sort();
    const key = JSON.stringify([state.user?.uid, path, query.toString()]);
    if (pendingReads.has(key)) return pendingReads.get(key);
    const controller = new AbortController();
    const promise = requestApi(
      path,
      query,
      method,
      body,
      controller.signal,
    ).finally(() => {
      if (pendingReads.get(key) === promise) pendingReads.delete(key);
    });
    promise.cancel = () => controller.abort();
    pendingReads.set(key, promise);
    return promise;
  }
  async function requestApi(
    path,
    params = new URLSearchParams(),
    method = "GET",
    body,
    signal,
  ) {
    if (preview) {
      if (method !== "GET") throw new Error("Preview actions are disabled.");
      return demoApi(path, params);
    }
    const token = await state.user.getIdToken();
    const response = await fetcher(
      "/api/admin/" + path + (params.size ? "?" + params : ""),
      {
        method,
        headers: {
          Authorization: "Bearer " + token,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        cache: "no-store",
        signal: signal
          ? AbortSignal.any([signal, AbortSignal.timeout(20000)])
          : AbortSignal.timeout(20000),
      },
    ).catch((error) => {
      if (path === "session" && error.name === "TimeoutError") {
        throw Object.assign(
          new Error(
            "The server access check took too long. Select Retry dashboard to reconnect using your signed-in account.",
          ),
          { status: 503 },
        );
      }
      throw error;
    });
    let value;
    try {
      value = await response.json();
    } catch {
      throw new Error(
        "Authenticated dashboard API is unavailable. Check the backend deployment and Hosting route.",
      );
    }
    if (!response.ok) {
      const error = new Error(
        value.error || "Request failed (" + response.status + ").",
      );
      error.status = response.status;
      throw error;
    }
    return value;
  }
  async function refreshUltraPending() {
    try {
      const result = await api("ultra-pending");
      state.pendingUltra = Math.max(0, Number(result.count) || 0);
      nav();
    } catch { /* The request list still reports a read error if access is unavailable. */ }
  }
  function nav() {
    let section = "";
    $("navigation").innerHTML = MODULES.map((module) => {
      const permitted =
        module.id === 'website' ? (preview || !state.session.deniedResources?.includes('websiteInsights')) :
        preview || module.id === "overview" || module.id === "treasury"
          ? preview ||
            module.id === "overview" ||
            (!state.session.deniedResources?.includes("treasury") &&
              state.session.roles.some((role) =>
                ["super_admin", "finance"].includes(role),
              ))
          : module.resources.some((resource) =>
              state.session.resources.includes(resource),
            );
      if (!permitted) return "";
      let heading = "";
      if (module.section !== section) {
        section = module.section;
        heading = '<div class="nav-group">' + escape(section) + "</div>";
      }
      return (
        heading +
        '<button class="nav-button" data-module="' +
        module.id +
        '" ' +
        ' aria-current="' +
        (state.module === module.id ? "page" : "false") +
        '"><span class="nav-icon" aria-hidden="true">' +
        module.icon +
        "</span>" +
        escape(module.label) +
        (module.id === "subscriptions" && state.pendingUltra > 0 ? '<span class="badge warn" style="margin-left:auto">' + state.pendingUltra + ' Ultra</span>' : '') +
        "</button>"
      );
    }).join("");
    $("navigation")
      .querySelectorAll("[data-module]")
      .forEach(
        (button) => (button.onclick = () => openModule(button.dataset.module)),
      );
  }
  function showContent(view) {
    for (const id of [
      "overview",
      "website-insights",
      "records",
      "treasury",
      "health",
      "detail-page",
      "module-insights",
    ])
      $(id).hidden = id !== view && !(id === "module-insights" && view === "records");
    $("resource-tabs").hidden = view !== "records";
  }
  async function openModule(id, selection = null) {
    pendingReads.forEach((promise) => promise.cancel?.());
    pendingReads.clear();
    state.userSummaryRequest = (state.userSummaryRequest || 0) + 1;
    state.relatedOrigin = null;
    state.relatedUserId = null;
    state.module = id;
    state.parent = null;
    state.nested = null;
    state.eventDay = null;
    state.previous = [];
    state.cursor = null;
    state.rows = [];
    state.request++;
    $("dialog").hidden = true;
    document.body.classList.remove("nav-open");
    $("mobile-nav").setAttribute("aria-expanded", "false");
    const module = MODULES.find((item) => item.id === id) || MODULES[0];
    $("page-title").textContent = module.label;
    $("topbar-current").textContent = module.label;
    const introductions = {
      overview: ["Your platform at a glance", "A clear view of activity, money and the work that needs attention."],
      website: ["Audience & growth", "See visits, page views and Android download interest over time."],
      users: ["People & accounts", "Review customer profiles, app settings, plans and account activity."],
      team: ["Team access", "See who can use this portal and manage their roles and restrictions."],
      subscriptions: ["Plans & pricing", "Review subscriptions, pricing and promotion records."],
      treasury: ["Finance workspace", "Monitor the main account, internal ledger and reconciliation."],
      wallets: ["Money movement", "Review wallet funding, transfers, withdrawals and orders."],
      events: ["Event performance", "Monitor events, ticket sales, boosts and the calendar."],
      venues: ["Places & bookings", "Review venues, spaces and booking requests."],
      skills: ["Services marketplace", "Review providers, services and bookings."],
      moderation: ["Trust & support", "Work through moderation and customer support cases."],
      community: ["Community activity", "Review communication metadata and related requests."],
      operations: ["Platform operations", "Check service health, webhooks and audit history."],
    };
    $("page-description").textContent = introductions[id]?.[1] || "Review records and activity.";
    document.querySelector(".page-kicker").textContent = introductions[id]?.[0] || "Workspace";
    nav();
    notice(
      preview
        ? "LOCAL PREVIEW · Example data · Backend disconnected · All changes disabled."
        : "",
    );
    $("event-panel").hidden = id !== "events";
    $("related-back").hidden = true;
    if (id === "overview") {
      showContent("overview");
      await loadOverview();
      return;
    }
    if (id === "treasury") {
      showContent("treasury");
      await loadTreasury();
      return;
    }
    if (id === 'website') {
      $("page-description").textContent = 'Website visits and Android download interest for the selected dates.';
      showContent('website-insights');
      await loadWebsiteInsights();
      return;
    }
    if (id === "users" && !selection) {
      $("period").value = "all";
      $("custom-dates").hidden = true;
    }
    showContent("records");
    state.resource =
      selection?.resource ||
      (id === "subscriptions" && state.pendingUltra > 0 && state.session.resources.includes("ultraAccessRequests") ? "ultraAccessRequests" : null) ||
      module.resources.find((resource) =>
        state.session.resources.includes(resource),
      ) ||
      module.resources[0];
    renderTabs();
    if (selection) {
      if (selection.sort) $("record-sort").value = selection.sort;
      $("search-field").value = selection.searchField || "userId";
      $("record-search").value = selection.search || "";
      syncSearchHint();
    }
    if (id === "operations") loadHealth();
    else $("health").hidden = true;
    await Promise.all([
      loadRecords(),
      loadResourceInsights(),
      id === "events" && !selection ? loadEvents() : Promise.resolve(),
    ]);
  }
  function renderTabs() {
    const module = MODULES.find((module) => module.id === state.module);
    $("resource-tabs").innerHTML = module.resources
      .filter((resource) => state.session.resources.includes(resource))
      .flatMap(resource => resource === "walletTransactions" && !state.session.deniedResources?.includes("wallet")
        ? [resource, "usdTransactions"] : [resource])
      .map(
        (resource) =>
          '<button type="button" class="' +
          (resource === state.resource ? "active" : "") +
          '" data-resource="' +
          resource +
          '">' +
          escape(wordsForResource(resource)) +
          "</button>",
      )
      .join("");
    $("resource-tabs")
      .querySelectorAll("[data-resource]")
      .forEach(
        (button) =>
          (button.onclick = () => {
            state.resource = button.dataset.resource;
            state.rows = [];
            $("table").innerHTML = "";
            state.parent = null;
            state.nested = null;
            state.previous = [];
            state.cursor = null;
            renderTabs();
            loadRecords();
            loadResourceInsights();
          }),
      );
    const resource = resourceDefinition(state.resource);
    const statusSelect = $("record-status");
    if (!state.defaultStatuses) state.defaultStatuses = statusSelect.innerHTML;
    statusSelect.innerHTML = state.resource === "usdTransactions"
      ? '<option value="all">All statuses</option><option value="paid">Paid</option><option value="payment_failed">Payment failed</option><option value="creating">Creating</option><option value="pending">Pending</option><option value="review">Review</option>'
      : state.defaultStatuses;
    $("parent-wrap").hidden = !resource.parent;
    $("nested-wrap").hidden = !resource.grandchild;
    $("parent-label").textContent =
      resource.parent === "events" ? "Event ID" : "User ID";
    $("parent-id").value = state.parent || "";
    $("nested-id").value = state.nested || "";
    $("record-status").disabled = !resource.fields.includes("status");
    $("source-label").textContent =
      wordsForResource(state.resource) + " · " + fieldLabel(resource.dateField);
    $("workflow-note").textContent =
      resource.notice ||
      (resource.newSchema
        ? "New admin workflow schema. It must be provisioned through the server rollout; absence is not treated as existing app data."
        : resource.privateMetadata
          ? "Metadata only. Message content, precise location, attachments and credentials are excluded."
          : resource.financial
            ? "Review payments and customer activity. Contact details are masked. Recorded payments cannot be edited here."
            : "");
    const allowed = [
      "id",
      ...[
        "userId",
        "eventId",
        "transferId",
        "orderId",
        "requestId",
        "checkoutSessionId",
        "hostId",
        "providerId",
        "clientId",
        "username",
        "displayName",
        "name",
        "invoiceNumber",
      ].filter((field) => resource.fields.includes(field)),
    ];
    $("search-field").innerHTML = allowed
      .map(
        (field) =>
          '<option value="' +
          field +
          '">' +
          (field === "id" ? "Record ID" : escape(titleCase(field))) +
          "</option>",
      )
      .join("");
    $("search-field").value = state.resource === "users" ? "displayName" : "id";
    syncSearchHint();
    $("record-search").value = "";
    $("record-status").value = "all";
    $("record-sort").value = state.resource === "users" && $("period").value === "all" ? "id" : "newest";
    syncRecordSort();
    $("event-panel").hidden =
      state.module !== "events" || state.resource !== "events";
  }
  function syncSearchHint() {
    const similar = ["username", "displayName", "name"].includes($("search-field").value);
    $("record-search-label").textContent = similar ? "Name contains or resembles" : "Exact match";
    $("record-search").placeholder = similar ? "Enter part of a name (2+ characters)…" : "Enter an exact ID or reference…";
  }
  $("search-field").onchange = syncSearchHint;
  function syncRecordSort() {
    const allDates = $("period").value === "all";
    const users = state.resource === "users";
    const options = $("record-sort");
    const idOption = options.querySelector('option[value="id"]');
    idOption.disabled = !allDates;
    idOption.textContent = users ? "All accounts · includes undated" : "Record ID · includes undated";
    for (const key of ["newest", "oldest"])
      options.querySelector(`option[value="${key}"]`).disabled = users && allDates;
    if (users && allDates) $("record-sort").value = "id";
    else if (!allDates && $("record-sort").value === "id")
      $("record-sort").value = "newest";
  }
  async function loadResourceInsights() {
    const request = (state.insightsRequest || 0) + 1;
    state.insightsRequest = request;
    const resource = state.resource, module = state.module, target = $("module-insights");
    if (resource === "usdTransactions") return; // Returned with the transaction page.
    if (RESOURCES[resource]?.parent && !state.parent) {
      target.innerHTML = '<div class="card insight-empty">Choose a parent record to see its activity summary.</div>';
      return;
    }
    target.innerHTML = '<div class="loader">Loading workspace insights…</div>';
    try {
      const params = rangeParams();
      params.set("resource", resource);
      if (state.parent) params.set("parent", state.parent);
      if (state.nested) params.set("nested", state.nested);
      const result = await api("resource-insights", params);
      if (request !== state.insightsRequest || resource !== state.resource || module !== state.module) return;
      const format = (value) => value == null ? "—" : Number(value).toLocaleString("en-SL");
      const label = wordsForResource(resource);
      const mainLabel = resource === "users" ? "New accounts" : "Total records";
      const cards = [
        [mainLabel, format(result.total), result.exact ? "Exact count for selected period" : "Count unavailable"],
        resource === "users"
          ? ["Verified accounts", format(result.verifiedTotal), result.verifiedTotal == null ? "Count unavailable" : "Exact count for selected period"]
          : ["Records sampled", format(result.sampleSize), "Latest records used for charts"],
        [result.facets?.[0]?.label || "Breakdown", result.facets?.[0]?.values?.[0]?.label || "—", result.facets?.[0]?.values?.[0] ? format(result.facets[0].values[0].count) + " in chart sample" : "No categories recorded"],
      ];
      const maxDaily = Math.max(1, ...(result.daily || []).map((day) => day.count));
      const trend = result.daily?.length
        ? '<div class="insight-trend" role="img" aria-label="Daily activity in the bounded sample">' +
          result.daily.map((day) => '<div class="insight-day" title="' + escape(day.date + ': ' + day.count) +
          '"><span style="height:' + Math.max(2, Math.round(day.count / maxDaily * 100)) +
          '%"></span><small>' + escape(day.date.slice(5)) + '</small></div>').join('') + '</div>'
        : '<p class="muted">No dated records in this sample.</p>';
      const facetCards = (result.facets || []).slice(0, 2).map((facet) => {
        const max = Math.max(1, ...facet.values.map((item) => item.count));
        return '<div class="card insight-chart-card"><div class="card-heading"><div><div class="eyebrow">' +
          (resource === "users" && facet.label === "Account type" ? "New accounts in selected period" : "Sample breakdown") + '</div><h3>' +
          escape(facet.label) + '</h3></div></div><div class="insight-bars">' +
          facet.values.map((item) => '<div class="insight-bar-row"><span title="' + escape(item.label) + '">' +
            escape(item.label) + '</span><div class="insight-bar-track"><span style="width:' +
            Math.round(item.count / max * 100) + '%"></span></div><strong>' +
            format(item.count) + '</strong></div>').join('') + '</div></div>';
      });
      target.innerHTML = '<div class="section-heading"><div><div class="eyebrow">Workspace insights</div><h2>' +
        escape(label) + ' at a glance</h2></div><span class="section-caption">Selected period · UTC</span></div><div class="metric-grid module-insight-kpis">' +
        cards.map(([title, value, note]) => '<div class="card insight-kpi"><div class="metric-label">' + escape(title) +
          '</div><div class="metric-value">' + escape(value) + '</div><div class="metric-definition">' + escape(note) + '</div></div>').join('') +
        '</div><div class="insight-visual-grid"><div class="card insight-chart-card"><div class="card-heading"><div><div class="eyebrow">Activity</div><h3>Recent daily activity</h3></div></div>' + trend + '</div>' +
        facetCards.join('') + '</div><p class="insight-coverage">' +
        (result.exact ? 'Total uses a database count. ' : 'Exact total is unavailable. ') +
        'Charts use up to ' + format(result.sampleSize) + ' recent records' +
        (result.limited ? ' from a larger matching set' : '') +
        '; they are directional, not a full distribution. For account types, legacy Basic plans count as Pro and expired plans count as Free. Table search does not change these period charts.</p>' +
        (result.errors?.length ? '<p class="notice">Some insights are unavailable: ' + escape(result.errors.join(' · ')) + '</p>' : '');
    } catch (error) {
      if (request === state.insightsRequest)
        target.innerHTML = '<div class="notice error">Workspace insights could not load: ' + escape(error.message) + '</div>';
    }
  }
  async function loadRecords(cursor = null) {
    if (cursor === null) state.currentCursor = null;
    if (resourceDefinition(state.resource).parent && !state.parent) {
      $("table").innerHTML =
        '<div class="empty">Choose a parent event or user ID above to inspect this subcollection.</div>';
      $("page-label").textContent = "Parent record required";
      $("records-loading").hidden = true;
      return;
    }
    const request = ++state.request;
    const usd = state.resource === "usdTransactions";
    if (usd) {
      state.rows = [];
      $("table").innerHTML = "";
      $("module-insights").innerHTML = '<div class="loader">Loading USD activity…</div>';
    }
    $("records-error").hidden = true;
    $("records-loading").hidden = false;
    $("next").disabled = true;
    $("previous").disabled = true;
    try {
      const params = rangeParams();
      params.set("resource", state.resource);
      params.set("status", $("record-status").value);
      params.set("sort", $("record-sort").value);
      if (state.parent) params.set("parent", state.parent);
      if (state.nested) params.set("nested", state.nested);
      if ($("record-search").value.trim()) {
        params.set("search", $("record-search").value.trim());
        params.set("searchField", $("search-field").value);
      }
      if (cursor) params.set("cursor", cursor);
      const result = await api(usd ? "usd-transactions" : "records", params);
      if (request !== state.request) return;
      if (usd) $("module-insights").innerHTML = usdActivityMarkup(result.summary, false);
      state.rows = result.rows;
      state.cursor = result.cursor;
      renderTable(state.rows);
      $("page-label").textContent =
        state.rows.length +
        " results · page " +
        (state.previous.length + 1) +
        " · " + (result.searchMode || $("record-sort").selectedOptions[0].textContent) +
        (result.limited ? " · first 2,000 records searched" : "");
      $("next").disabled = !state.cursor;
      $("previous").disabled = !state.previous.length;
      $("last-refresh").textContent =
        "Loaded " +
        new Date().toLocaleTimeString() +
        (usd ? " · USD activity cached up to 30 seconds" : " · results cached up to 5 seconds");
    } catch (error) {
      if (request !== state.request) return;
      if (usd) $("module-insights").innerHTML = "";
      if ([401, 403].includes(error.status)) state.rows = [];
      $("records-error").hidden = false;
      $("records-error").textContent = error.message;
      renderTable(state.rows);
      $("page-label").textContent = state.rows.length
        ? "Previous results shown; refresh failed."
        : "No successful read. Permission errors are not empty results.";
    } finally {
      if (request === state.request) $("records-loading").hidden = true;
    }
  }
  function renderTable(rows) {
    if (!rows.length) {
      $("table").innerHTML =
        '<div class="empty">No activity found for these filters.<p class="small">Try a different date period or clear the search.</p></div>';
      return;
    }
    const fields = columnsFor(state.resource).filter(
      (key) =>
        !["walletBalance", "walletHeldBalance"].includes(key) ||
        ((preview ||
          state.session.roles.some((role) =>
            ["super_admin", "finance"].includes(role),
          )) &&
          !state.session.deniedResources?.includes("wallet")),
    );
    $("table").innerHTML =
      "<table><thead><tr>" +
      fields
        .map((field) => "<th>" + escape(fieldLabel(field)) + "</th>")
        .join("") +
      "<th>Review</th></tr></thead><tbody>" +
      rows
        .map(
          (row, index) =>
            "<tr>" +
            fields
              .map(
                (field) =>
                  '<td><span class="cell" title="' +
                  escape(
                    isPersonField(field)
                      ? personFor(row, field).name
                      : displayCell(row, field),
                  ) +
                  '">' +
                  (field === "status"
                    ? badge(row.data[field] || "not recorded")
                    : isPersonField(field)
                      ? "<strong>" +
                        escape(personFor(row, field).name) +
                        '</strong><span class="customer-contact">' +
                        escape(contactText(personFor(row, field))) +
                        "</span>"
                      : escape(displayCell(row, field))) +
                  "</span></td>",
              )
              .join("") +
            '<td><button class="inspect" type="button" data-open="' +
            index +
            '">View details →</button></td></tr>',
        )
        .join("") +
      "</tbody></table>";
    $("table")
      .querySelectorAll("[data-open]")
      .forEach(
        (button) =>
          (button.onclick = () =>
            openDetail(rows[Number(button.dataset.open)])),
      );
  }
  async function openDetail(row) {
    const session = state.session,
      resource = state.resource;
    state.returnFocus = document.activeElement;
    $("user-profile-view").hidden = true;
    $("detail-fields").hidden = false;
    if (resource === "users") {
      $("detail-page").append($("dialog"));
      $("dialog").className = "detail-page-content";
      $("dialog").querySelector(".dialog-card").setAttribute("role", "region");
      $("dialog").querySelector(".dialog-card").removeAttribute("aria-modal");
      $("close-detail").textContent = "← Back to users";
    } else {
      document.body.append($("dialog"));
      $("dialog").className = "dialog";
      $("dialog").querySelector(".dialog-card").setAttribute("role", "dialog");
      $("dialog")
        .querySelector(".dialog-card")
        .setAttribute("aria-modal", "true");
      $("close-detail").textContent = "Close";
    }
    try {
      const params = new URLSearchParams({
        resource: state.resource,
        id: row.id,
      });
      if (state.parent) params.set("parent", state.parent);
      if (state.nested) params.set("nested", state.nested);
      const detail =
        resource === "usdTransactions" ? row : resource === "users"
          ? { ...row, data: row.data || {}, version: null }
          : await api("record", params);
      if (session !== state.session || resource !== state.resource) return;
      state.detail = detail;
      $("dialog-title").textContent = recordTitle(state.resource, detail);
      $("detail-source").textContent =
        "Summary · " + wordsForResource(state.resource);
      const technicalKeys = (key) =>
        /Id$|Ids$|^metadata$|^monime$|^audit$|^wallet$|^financialAccount$|^contentAccess$|^adminLimits$|^participantIds$|^coHosts$/.test(
          key,
        );
      const summaryFields = [
        ...new Set([
          ...columnsFor(state.resource),
          ...Object.keys(detail.data).filter((key) => !technicalKeys(key)),
        ]),
      ];
      $("detail-fields").innerHTML = summaryFields
        .filter(
          (key) =>
            detail.data[key] != null ||
            detail.people?.[key] ||
            (state.resource === "users" && key === "userId"),
        )
        .map(
          (key) =>
            "<div><dt>" +
            escape(fieldLabel(key)) +
            "</dt><dd>" +
            (isPersonField(key)
              ? "<strong>" +
                escape(personFor(detail, key).name) +
                '</strong><span class="customer-contact">' +
                escape(contactText(personFor(detail, key))) +
                "</span>"
              : escape(displayCell(detail, key))) +
            "</dd></div>",
        )
        .join("");
      $("technical-info").innerHTML =
        '<summary>Technical references · optional</summary><p class="small muted">For investigating a specific record or contacting technical support.</p><dl class="detail-fields"><div><dt>Record reference</dt><dd>' +
        escape(detail.id) +
        "</dd></div>" +
        Object.entries(detail.data)
          .filter(([key]) => technicalKeys(key) && !isPersonField(key))
          .map(
            ([key, value]) =>
              "<div><dt>" +
              escape(fieldLabel(key)) +
              "</dt><dd>" +
              escape(readable(key, value)) +
              "</dd></div>",
          )
          .join("") +
        (detail.linkage
          ? "<div><dt>Wallet account checks</dt><dd>" +
            escape(readable("linkage", detail.linkage)) +
            "</dd></div>"
          : "") +
        "</dl>";
      $("technical-info").open = false;
      $("action-form").hidden = true;
      $("access-form").hidden = true;
      $("detail-actions").innerHTML = Object.entries(ACTIONS)
        .filter(
          ([name, action]) =>
            action.resource === state.resource &&
            !["event.manage", "event.charges", "event.scan", "event.notify", "event.boost", "event.configure"].includes(name) &&
            state.session.actions.includes(name),
        )
        .map(
          ([name, action]) =>
            '<button data-action="' +
            name +
            '">' +
            escape(action.label) +
            "</button>",
        )
        .join("");
      if (
        ["users", "adminRoleAssignments"].includes(state.resource) &&
        (preview || state.session.canManageAccess)
      ) {
        const button = document.createElement("button");
        button.textContent = "Manage dashboard access";
        button.onclick = () => openAccess(detail.id);
        $("detail-actions").append(button);
      }
      $("detail-actions")
        .querySelectorAll("[data-action]")
        .forEach(
          (button) =>
            (button.onclick = () => showAction(button.dataset.action)),
        );
      $("action-notice").textContent = resourceDefinition(state.resource).financial
        ? "Financial history is read-only. No balance edits, payment retries, refunds or releases are offered."
        : state.session.actions.length
          ? "Changes require a reason and are recorded atomically with an audit entry."
          : "Management actions are unavailable until authorised server rollout enables them.";
      renderRelated(detail.id);
      $("dialog").hidden = false;
      if (resource === "users") {
        $("detail-actions")
          .querySelectorAll("[data-action]")
          .forEach((button) => (button.disabled = true));
        state.userPeriod = "this-month";
        showContent("detail-page");
        $("page-title").textContent =
          detail.data.displayName || detail.data.name || "Customer account";
        $("page-description").textContent = "Profile, wallet and activity";
        $("detail-fields").hidden = true;
        $("user-profile-view").hidden = false;
        await renderUserProfile(detail.id);
      }
      $("close-detail").focus();
    } catch (error) {
      if (error.name !== "AbortError") notice(error.message, "error");
    }
  }
  async function renderUserProfile(id) {
    const session = state.session,
      request = (state.userSummaryRequest || 0) + 1;
    state.userSummaryRequest = request;
    $("user-profile-view").innerHTML =
      '<div class="loader">Loading customer wallet and activity…</div>';
    try {
      const range = dateRange(state.userPeriod || "this-month", new Date());
      const params = new URLSearchParams({ id });
      if (range) {
        params.set("from", range.start.toISOString().slice(0, 10));
        params.set("to", new Date(+range.end - 1).toISOString().slice(0, 10));
      }
      const result = await api("user-summary", params);
      if (
        request !== state.userSummaryRequest ||
        session !== state.session ||
        state.detail?.id !== id
      )
        return;
      const d = result.profile.data,
        p = result.profileDetails || {},
        name = d.displayName || d.name || d.username || "Customer";
      state.detail = result.profile;
      $("detail-actions")
        .querySelectorAll("[data-action]")
        .forEach((button) => (button.disabled = !result.profile.version));
      const item = (label, value) =>
        '<div class="profile-field"><span>' +
        escape(label) +
        "</span><strong>" +
        escape(value ?? "Not recorded") +
        "</strong></div>";
      const card = (label, value, note) =>
        '<div class="card"><div class="metric-label">' +
        escape(label) +
        '</div><div class="metric-value">' +
        escape(value) +
        '</div><p class="small muted">' +
        escape(note) +
        "</p></div>";
      const setting = (label, value) =>
        '<div class="account-setting"><span>' + escape(label) +
        '</span><strong>' + escape(value) + '</strong></div>';
      const f = result.finance;
      const usd = result.usdWallet;
      const usdDetails = !result.financialAccess || usd === undefined ? "" :
        '<section class="card app-settings-card"><div class="card-heading"><h3>USD account</h3></div>' +
        (usd === null ? '<p class="muted">No USD wallet linked to this user.</p>' :
          '<div class="account-settings-grid">' +
          setting("Available balance", formatAccountAmount(usd.availableMinor, "USD")) +
          setting("Financial account ID", usd.id || "Unavailable") +
          setting("Account name", usd.name || "Unavailable") +
          setting("UVAN", usd.uvan || "Unavailable") +
          setting("Linked", readable("createdAt", usd.linkedAt)) +
          (usd.status ? setting("Account status", usd.status) : "") + '</div>' +
          (usd.unavailable ? '<p class="notice">USD account details could not be verified. Refresh to retry.</p>' : "")) +
        '</section>';
      $("user-profile-view").innerHTML =
        '<div class="user-layout"><aside class="user-sidebar card"><div class="user-avatar">' +
        escape(name[0].toUpperCase()) +
        "</div><h2>" +
        escape(name) +
        '</h2><p class="muted">' +
        escape(
          readable("accountType", d.accountType || d.userPlan || "Customer"),
        ) +
        "</p>" +
        item("Email", p.email || d.email) +
        item("Phone", p.phone || d.phone) +
        item("City / district", d.location) +
        item("Recorded plan", readable("plan", d.userPlan || d.accountType)) +
        item("Joined", readable("onboardingCompletedAt", p.joinedAt || d.onboardingCompletedAt || d.createdAt)) +
        item("Account status", result.authStatus) +
        (result.financialAccess
          ? item("Current wallet balance", leones(d.walletBalance ?? NaN)) +
            item("Held funds", leones(d.walletHeldBalance ?? NaN)) +
            item("Financial account ID", d.monimeFinancialAccountId || d.financialAccount?.accountId || d.financialAccount?.id) +
            item("Account currency", d.financialAccount?.currency || d.wallet?.currency) +
            item("Account UVAN", d.monimeUvan || d.financialAccount?.uvan)
          : '<p class="muted">Wallet details are restricted for your role.</p>') +
        '<div class="account-control-shortcuts"><div class="eyebrow">Account controls</div><button id="profile-settings">App account settings →</button><button id="profile-permissions" ' +
        (!(preview || state.session.canManageAccess) ? "disabled" : "") +
        '>Team portal permissions →</button></div></aside><section><div class="profile-toolbar"><h2>Wallet & activity</h2><div class="profile-periods">' +
        [
          ["today", "Daily"],
          ["last-7", "Weekly"],
          ["this-month", "Monthly"],
          ["all", "All time"],
        ]
          .map(
            ([value, label]) =>
              '<button data-user-period="' +
              value +
              '" class="' +
              (state.userPeriod === value ? "active" : "") +
              '">' +
              label +
              "</button>",
          )
          .join("") +
        '</div></div><p class="muted small">Activity follows the selected period. Wallet balances are snapshots cached up to 5 seconds; account status up to 30 seconds.</p><div class="metric-grid user-metrics">' +
        (result.financialAccess
          ? card(
              "Current wallet balance",
              leones(d.walletBalance ?? NaN),
              "Internal wallet ledger · SLE",
            ) +
            card(
              "Held funds",
              leones(d.walletHeldBalance ?? NaN),
              "Shown separately; not added to balance",
            )
          : "") +
        card(
          "Wallet activity",
          f ? String(f.transactionCount ?? "—") : "—",
          "Recorded wallet entries in period",
        ) +
        card(
          "Tickets",
          result.tickets ? String(result.tickets.count) : "—",
          "Issued in selected period",
        ) +
        (f
          ? card(
              "Wallet funding",
              leones(f.funding),
              "Confirmed recorded funding",
            ) +
            card(
              "Withdrawals",
              leones(f.withdrawalPrincipal),
              "Confirmed principal · excludes charges",
            )
          : "") +
        '</div>' + usdDetails + '<section class="card app-settings-card profile-details-card"><div class="card-heading"><div><div class="eyebrow">Customer profile</div><h3>Contact & address</h3></div></div><div class="account-settings-grid">' +
        setting("Sign-in email", p.email || d.email || "Not recorded") +
        setting("Backup email", p.contactAccess ? p.backupEmail || "Not recorded" : "Restricted for this role") +
        setting("Phone", p.phone || d.phone || "Not recorded") +
        setting("City / district", d.location || "Not recorded") +
        setting("Street address", p.contactAccess ? p.streetAddress || "Not recorded" : "Restricted for this role") +
        setting("Address city", p.contactAccess ? p.city || "Not recorded" : "Restricted for this role") +
        setting("Region", p.contactAccess ? p.region || "Not recorded" : "Restricted for this role") +
        setting("Postal code", p.contactAccess ? p.postalCode || "Not recorded" : "Restricted for this role") +
        setting("Country", p.contactAccess ? p.country || "Not recorded" : "Restricted for this role") +
        setting("Username", d.username || "Not recorded") +
        setting("Last sign-in", readable("createdAt", p.lastSignInAt)) +
        '</div><p class="muted small">Sign-in details come from Firebase Authentication. The personal address comes from the customer’s private app address record. Blank fields have not been supplied by the customer.</p></section><section id="app-account-settings" class="card app-settings-card"><div class="card-heading"><div><div class="eyebrow">Customer app</div><h3>App account settings</h3></div></div><div class="account-settings-grid">' +
        setting("Account status", result.authStatus) +
        setting("Verification", d.verified === true ? "Verified" : d.verified === false ? "Not verified" : "Not recorded") +
        setting("Current plan", readable("plan", d.userPlan || d.accountType || "Not recorded")) +
        setting("Publishing limit", d.adminLimits?.maxPublishedEventsTotal == null ? "Default" : String(d.adminLimits.maxPublishedEventsTotal)) +
        '</div><p class="muted small">These settings apply to the customer app. Team portal access is managed separately.</p>' +
        (state.session.actions.some((action) => action.startsWith("user."))
          ? '<button id="jump-account-actions" type="button">View available account actions →</button>'
          : '<p class="small muted">Changes are not enabled for your role or this server.</p>') +
        '</section>' +
        (result.limited
          ? '<p class="notice">Amounts summarize up to 50 recent wallet entries. Narrow the period for complete figures. Counts use server aggregations.</p>'
          : "") +
        result.errors
          .map(
            (error) =>
              '<p class="notice">' +
              escape(error.source) +
              ": " +
              escape(error.message) +
              "</p>",
          )
          .join("") +
        '<div class="card user-history"><div class="profile-toolbar"><h3>Recent wallet activity</h3><div><button id="profile-all-transactions">All transactions</button><button id="profile-all-tickets">All tickets</button></div></div><div class="user-transaction-list">' +
        (result.transactions.length
          ? result.transactions
              .map(
                (row) =>
                  '<div class="user-transaction"><div><strong>' +
                  escape(activityLabel(row.data.type)) +
                  '</strong><span class="small muted">' +
                  escape(readable("timestamp", row.data.timestamp)) +
                  '</span></div><div><span class="muted small">Recorded amount</span><strong>' +
                  escape(displayCell(row, "amount")) +
                  "</strong></div><div>" +
                  badge(row.data.status || "not recorded") +
                  "</div></div>",
              )
              .join("")
          : '<p class="muted">No wallet activity available for this period.</p>') +
        '</div><p class="small muted">Missing payment status means unconfirmed; it is not assumed to be successful.</p></div></section></div>';
      $("user-profile-view")
        .querySelectorAll("[data-user-period]")
        .forEach(
          (button) =>
            (button.onclick = () => {
              state.userPeriod = button.dataset.userPeriod;
              renderUserProfile(id);
            }),
        );
      $("profile-permissions").onclick = () => {
        openAccess(id);
        $("access-form").scrollIntoView?.({
          block: "start",
          behavior: "smooth",
        });
      };
      $("profile-settings").onclick = () =>
        $("app-account-settings").scrollIntoView?.({ block: "start", behavior: "smooth" });
      if ($("jump-account-actions"))
        $("jump-account-actions").onclick = () =>
          $("detail-actions").scrollIntoView?.({ block: "start", behavior: "smooth" });
      const related = async (module, resource) => {
        $("dialog").hidden = true;
        $("period").value = "all";
        await openModule(module, {
          resource,
          searchField: "userId",
          search: id,
        });
        state.relatedOrigin = "users";
        state.relatedUserId = id;
        $("related-back").hidden = false;
        $("related-back").textContent = "← Back to user";
      };
      $("profile-all-transactions").disabled =
        !state.session.resources.includes("walletTransactions");
      $("profile-all-tickets").disabled =
        !state.session.resources.includes("tickets");
      $("profile-all-transactions").onclick = () =>
        related("wallets", "walletTransactions");
      $("profile-all-tickets").onclick = () => related("events", "tickets");
    } catch (error) {
      if (request === state.userSummaryRequest)
        $("user-profile-view").innerHTML =
          '<p class="notice error">' + escape(error.message) + "</p>";
    }
  }
  async function openAccess(id) {
    $("action-form").hidden = true;
    $("access-form").hidden = false;
    $("access-status").textContent = "Loading dashboard permissions…";
    $("save-access").disabled = true;
    try {
      const value = preview
        ? {
            id,
            active: false,
            roles: [],
            deniedResources: [],
            deniedActions: [],
            version: 0,
            status: "example",
            catalog: {
              roles: [
                "super_admin",
                "finance",
                "operations",
                "support",
                "analyst",
              ],
              resources: [
                ...Object.keys(RESOURCES),
                "treasury",
                "operationsHealth",
                "websiteInsights",
              ],
              actions: Object.keys(ACTIONS),
            },
          }
        : await api("dashboard-access", new URLSearchParams({ id }));
      if (state.detail?.id !== id || $("access-form").hidden) return;
      state.access = value;
      const descriptions = {
        super_admin:
          "Owner: manage dashboard access and all permitted operations",
        finance: "Finance: treasury and wallet records",
        operations:
          "Operations: events, venues, services and account moderation",
        support: "Support: account and community metadata",
        analyst: "Analyst: read-only reporting",
      };
      const checklist = (element, items, selected, kind) =>
        ($(element).innerHTML = items
          .map(
            (key) =>
              '<label class="permission-option"><input type="checkbox" data-permission="' +
              kind +
              '" value="' +
              escape(key) +
              '" ' +
              (selected.includes(key) ? "checked" : "") +
              "><span>" +
              escape(
                kind === "role"
                  ? descriptions[key]
                  : kind === "action"
                    ? ACTIONS[key].label
                    : titleCase(key),
              ) +
              "</span></label>",
          )
          .join(""));
      checklist("access-roles", value.catalog.roles, value.roles, "role");
      checklist(
        "access-resources",
        value.catalog.resources,
        value.deniedResources,
        "resource",
      );
      checklist(
        "access-actions",
        value.catalog.actions,
        value.deniedActions,
        "action",
      );
      $("access-active").checked = value.active;
      $("access-reason").value = "";
      $("access-status").textContent = preview
        ? "Preview only. Sign in to manage actual dashboard permissions."
        : !state.session.accessManagementEnabled
          ? "Server access management is not enabled."
          : value.status +
            " · version " +
            value.version +
            ". Saving requires the user to sign in again.";
      $("save-access").disabled =
        preview ||
        !state.session.accessManagementEnabled ||
        id === state.session.uid;
      if (!preview && id === state.session.uid)
        $("access-status").textContent =
          "Another dashboard owner must change your access; self-edits are blocked.";
    } catch (error) {
      $("access-status").textContent = error.message;
    }
  }
  $("cancel-access").onclick = () => {
    $("access-form").hidden = true;
  };
  $("access-form").onsubmit = async (event) => {
    event.preventDefault();
    const checked = (kind) =>
      [
        ...$("access-form").querySelectorAll(
          '[data-permission="' + kind + '"]:checked',
        ),
      ].map((input) => input.value);
    $("save-access").disabled = true;
    try {
      const result = await api(
        "dashboard-access",
        new URLSearchParams(),
        "POST",
        {
          id: state.access.id,
          active: $("access-active").checked,
          roles: checked("role"),
          deniedResources: checked("resource"),
          deniedActions: checked("action"),
          expectedVersion: state.access.version,
          reason: $("access-reason").value,
          correlationId: crypto.randomUUID(),
        },
      );
      $("access-status").textContent = result.notice;
      state.access.version = result.version;
      await loadRecords();
      await loadResourceInsights();
    } catch (error) {
      $("access-status").textContent = error.message;
    } finally {
      $("save-access").disabled = preview;
    }
  };
  function renderRelated(id) {
    let links = [];
    if (
      state.resource === "walletTransactions" &&
      state.session.roles.some((role) =>
        ["finance", "super_admin"].includes(role),
      )
    ) {
      $("related-links").innerHTML =
        '<button id="inspect-provider">Check payment status</button><div id="provider-inspection" class="small"></div>';
      $("inspect-provider").onclick = async () => {
        $("provider-inspection").textContent = "Checking the payment provider…";
        try {
          const result = await api("reconcile", new URLSearchParams({ id }));
          $("provider-inspection").innerHTML =
            (result.providerChecks || [])
              .map(
                (check) =>
                  '<div class="list-line"><span>' +
                  escape(
                    {
                      "principal payout": "Withdrawal",
                      "principal transfer": "Transfer",
                      "platform fee transfer": "Platform charge",
                    }[check.kind] || titleCase(check.kind),
                  ) +
                  "</span>" +
                  badge(check.status) +
                  "</div>" +
                  (check.error
                    ? '<p class="muted">' + escape(check.error) + "</p>"
                    : ""),
              )
              .join("") +
            '<p class="muted">' +
            escape(result.notice || "") +
            "</p>";
        } catch (error) {
          $("provider-inspection").textContent = error.message;
        }
      };
      return;
    }
    if (state.resource === "users")
      links = [
        "followers",
        "following",
        "savedEvents",
        "notifications",
        "devices",
      ];
    if (state.resource === "events")
      links = ["eventGoing", "eventPolls", "raffleEntries", "raffleTickets"];
    if (state.resource === "eventPolls") links = ["pollVotes"];
    $("related-links").innerHTML = links
      .filter((resource) => state.session.resources.includes(resource))
      .map(
        (resource) =>
          '<button data-related="' +
          resource +
          '">' +
          escape(titleCase(resource)) +
          "</button>",
      )
      .join("");
    $("related-links")
      .querySelectorAll("[data-related]")
      .forEach(
        (button) =>
          (button.onclick = () => {
            const next = button.dataset.related;
            if (next === "pollVotes") state.nested = id;
            else state.parent = id;
            state.relatedOrigin = state.resource;
            state.relatedId = id;
            state.resource = next;
            state.previous = [];
            renderTabs();
            $("dialog").hidden = true;
            showContent("records");
            if (state.relatedOrigin === "users") {
              state.relatedUserId = id;
              $("period").value = "all";
              $("related-back").textContent = "← Back to user";
              $("parent-wrap").hidden = true;
            }
            $("page-title").textContent = titleCase(next);
            $("page-description").textContent =
              "Related records for " +
              (state.detail?.data.displayName ||
                state.detail?.data.name ||
                "this account");
            $("related-back").hidden = false;
            $("source-label").textContent =
              titleCase(next) +
              " · " +
              (state.detail?.data.displayName ||
                state.detail?.data.name ||
                "Related records");
            loadRecords();
            loadResourceInsights();
          }),
      );
  }
  function showAction(name) {
    $("action-form").hidden = false;
    $("action-title").textContent = ACTIONS[name].label;
    $("action-description").textContent = ACTIONS[name].description;
    $("action-form").dataset.action = name;
    $("reason").value = "";
    $("action-error").textContent = "";
    let extra = "";
    if (name === "user.setVerification")
      extra =
        '<label class="field"><span>Verification</span><select id="verified-value"><option value="true">Verified</option><option value="false">Not verified</option></select></label>';
    if (name === "user.publishLimit")
      extra =
        '<label class="field"><span>Maximum published events</span><input id="publishing-limit" type="number" min="1" max="10000" value="1" required></label>';
    if (name === "user.grantPlan")
      extra =
        '<label class="field"><span>Plan</span><select id="grant-plan"><option value="basic">Basic</option><option value="pro">Pro</option><option value="business">Business</option><option value="ultra">Ultra</option></select></label><label class="field"><span>Free trial period</span><select id="grant-duration">' +
        Array.from({ length: 12 }, (_, index) => '<option value="' + (index + 1) + '">' + (index + 1) + (index === 0 ? ' month' : ' months') + '</option>').join('') +
        '</select></label><p class="small muted">Starts now and expires automatically. No payment or wallet charge is created.</p>';
    if (name === "event.removeCoHost")
      extra =
        '<label class="field"><span>Existing co-host user ID</span><select id="co-host-id">' +
        (state.detail.data.coHosts || [])
          .map(
            (member) =>
              '<option value="' +
              escape(member.userId) +
              '">' +
              escape(member.userId) +
              "</option>",
          )
          .join("") +
        "</select></label>";
    if (name === "pricing.update") {
      const fields = Object.fromEntries(
        Object.entries(state.detail.data).filter(([key]) =>
          /^(basic|pro|business).*(PriceMajor)$|^boostPricePerDayMajor$/.test(
            key,
          ),
        ),
      );
      extra =
        '<label class="field"><span>Stored pricing fields to update (JSON)</span><textarea id="pricing-values">' +
        escape(JSON.stringify(fields, null, 2)) +
        "</textarea></label>";
    }
    $("action-extra").innerHTML = extra;
    $("reason").focus();
  }
  $("action-form").onsubmit = async (event) => {
    event.preventDefault();
    $("confirm-action").disabled = true;
    try {
      const payload = {
        action: $("action-form").dataset.action,
        id: state.detail.id,
        expectedVersion: state.detail.version,
        reason: $("reason").value.trim(),
        correlationId: crypto.randomUUID(),
      };
      if (payload.action === "user.setVerification")
        payload.verified = $("verified-value").value === "true";
      if (payload.action === "user.publishLimit")
        payload.limit = Number($("publishing-limit").value);
      if (payload.action === "user.grantPlan") {
        payload.plan = $("grant-plan").value;
        payload.durationMonths = Number($("grant-duration").value);
      }
      if (payload.action === "event.removeCoHost")
        payload.coHostId = $("co-host-id").value;
      if (payload.action === "pricing.update")
        payload.prices = JSON.parse($("pricing-values").value);
      await api("actions", new URLSearchParams(), "POST", payload);
      if (payload.action.startsWith("ultra.")) void refreshUltraPending();
      $("dialog").hidden = true;
      notice("Change saved with an audit record.", "success");
      await loadRecords();
      await loadResourceInsights();
    } catch (error) {
      $("action-error").textContent = error.message;
    } finally {
      $("confirm-action").disabled = false;
    }
  };
  async function loadWebsiteInsights() {
    const request=++state.request, target=$('website-insights');
    if (preview) {
      target.innerHTML='<div class="card"><h2>Live website insights</h2><p>Visit and Android download figures are available after dashboard sign-in. This preview is disconnected from the database and cannot show verified counts.</p><a href="/admin.html">Open live sign-in</a></div>';
      return;
    }
    const card=(label,value,note)=>'<div class="card"><div class="metric-label">'+escape(label)+'</div><div class="metric-value">'+escape(value)+'</div><p class="small muted">'+escape(note)+'</p></div>';
    target.innerHTML='<div class="loader">Loading website activity…</div>';
    try {
      const params=rangeParams();if($('period').value==='all')params.set('all','1');
      const result=await api('website-insights',params);
      if(request!==state.request || state.module!=='website')return;
      const t=result.totals, number=value=>new Intl.NumberFormat('en-SL').format(value||0), trend=result.days.slice(-31), max=Math.max(1,...trend.map(day=>day.pageViews));
      target.innerHTML='<div class="metric-grid">'+card('Visits',number(t.visits),'Browser-tab sessions · resets after 30 minutes of inactivity')+card('Page views',number(t.pageViews),'Website and privacy page loads, including repeat views')+card('Android download clicks',number(t.androidDownloads),'Download button clicks · not completed downloads or installs')+card('Clicks per 100 visits',t.visits?(t.androidDownloads/t.visits*100).toFixed(1):'—','Interest indicator · a visitor can download more than once')+'</div><div class="card" style="margin-top:20px"><h2>Page views by day</h2><p class="muted small">Latest '+trend.length+' days shown · UTC · blue bars show page views</p><div class="website-trend" role="img" aria-label="Daily page views; exact counts are in the table below">'+trend.map(day=>'<div class="website-trend-day" title="'+escape(day.date+': '+day.pageViews+' views')+'"><span style="height:'+Math.max(1,Math.round(day.pageViews/max*100))+'%"></span><small>'+escape(day.date.slice(8))+'</small></div>').join('')+'</div></div><div class="two-col" style="margin-top:20px"><div class="card"><h2>Pages viewed</h2><div class="list-line"><span>Hubpas website</span><strong>'+number(t.websiteViews)+'</strong></div><div class="list-line"><span>Privacy policy</span><strong>'+number(t.privacyViews)+'</strong></div></div><div class="card"><h2>About these numbers</h2><p>Tracking started '+escape(result.trackingStartedAt?new Date(result.trackingStartedAt).toLocaleDateString('en-GB',{timeZone:'UTC'}):'when collection is enabled')+'. Earlier visits and downloads cannot be recovered.</p><p class="muted small">Aggregate counts, not unique people. Known bots and rapid repeated clicks are filtered where possible. Blocked tracking or storage can cause undercounts or repeat sessions. No visitor identities are stored.</p></div></div><div class="card" style="margin-top:20px"><h2>Daily activity</h2><p class="muted small">'+(result.allTime?'All-time totals above; daily rows cover the latest 366 days.':'Selected date range · UTC')+'</p><div class="website-table-wrap"><table class="website-table"><thead><tr><th>Date</th><th>Visits</th><th>Page views</th><th>Android download clicks</th></tr></thead><tbody>'+[...result.days].reverse().map(day=>'<tr><td>'+escape(day.date)+'</td><td>'+number(day.visits)+'</td><td>'+number(day.pageViews)+'</td><td>'+number(day.androidDownloads)+'</td></tr>').join('')+'</tbody></table></div></div><p class="muted small">Updated '+escape(new Date(result.asOf).toLocaleTimeString('en-GB',{timeZone:'UTC'}))+' UTC · reports cached for up to 60 seconds.</p>';
    } catch(error) {if(request===state.request)target.innerHTML='<div class="error-box">Website insights could not load: '+escape(error.message)+'</div>';}
  }
  async function loadOverview() {
    const request = ++state.request;
    $("overview").innerHTML =
      '<div class="loader">Loading period summary…</div>';
    // Treasury is independent of the period summary. Start both requests now,
    // while one current access check can serve their overlapping verification.
    const treasuryResult =
      state.session.roles.some((role) => ["super_admin", "finance"].includes(role)) &&
      !state.session.deniedResources?.includes("treasury")
        ? api("treasury").then(
            (value) => ({ value }),
            (error) => ({ error }),
          )
        : null;
    try {
      const result = await api("overview", rangeParams());
      if (request !== state.request) return;
      const number = (value) =>
        value == null || !Number.isFinite(Number(value))
          ? "—"
          : Number(value).toLocaleString("en-SL");
      const share = (part, total) =>
        Number.isFinite(Number(part)) && Number(total) > 0
          ? Math.max(0, Math.min(100, Math.round((Number(part) / Number(total)) * 100)))
          : null;
      const cardByLabel = (label) => result.cards.find((card) => card.label === label);
      const registrations = cardByLabel("New registrations")?.value;
      const verified = cardByLabel("Verified registrations")?.value;
      const tickets = cardByLabel("Tickets created")?.value ?? cardByLabel("Tickets issued")?.value;
      const redeemed = cardByLabel("Redeemed tickets")?.value;
      const verifiedShare = share(verified, registrations);
      const redeemedShare = share(redeemed, tickets);
      const visual = (label, value, total, percent, tone, note) =>
        '<div class="progress-story"><div class="progress-ring ' + tone + '" style="--progress:' +
        (percent ?? 0) +
        '%" role="img" aria-label="' + escape(label + ': ' + (percent == null ? 'unavailable' : percent + '%')) +
        '"><div><strong>' + (percent == null ? '—' : percent + '%') +
        '</strong><span>of total</span></div></div><div class="progress-copy"><div class="eyebrow">' +
        escape(label) + '</div><h3>' + number(value) + ' <span>/ ' + number(total) +
        '</span></h3><p class="muted small">' + escape(note) + '</p></div></div>';
      const quickLinks = [
        ["events", "events", "Events & tickets", "See the calendar and ticket activity", "↗"],
        ["wallets", "walletTransactions", "Wallet operations", "Review funding and transfers", "⇄"],
        ["team", "adminRoleAssignments", "Team permissions", "Manage portal access", "♙"],
        ["moderation", "moderationCases", "Moderation queue", "Review cases and support", "⚑"],
      ].filter(([, resource]) => state.session.resources.includes(resource));
      const activityCards = [...result.cards];
      if (result.usd && !result.usd.error) {
        const u = result.usd;
        activityCards.push(
          { label: "USD transactions", value: u.count, definition: "All attempts in the selected period." },
          { label: "USD confirmed volume", amount: formatAccountAmount(u.volumeMinor, "USD"), definition: "Paid transactions, excluding card fees." },
          { label: "USD paid transactions", value: u.paid, definition: u.pending + " pending · " + u.failed + " failed · " + u.review + " for review" },
        );
      }
      $("overview").innerHTML =
        '<div class="dashboard-welcome"><div><div class="eyebrow">Management dashboard</div><h2>See what matters across Hubpas.</h2><p>Monitor the platform, spot changes and move straight to your team’s work.</p></div><div class="welcome-orbit" aria-hidden="true"><span></span><span></span><span></span></div></div>' +
        '<div class="section-heading"><div><div class="eyebrow">Selected period</div><h2>Platform activity</h2></div><span class="section-caption">Live server counts</span></div><div class="metric-grid overview-kpis">' +
        activityCards.map((card, index) =>
          '<div class="card metric-card metric-tone-' + index % 4 + '"><div class="metric-top"><span class="metric-icon" aria-hidden="true">' +
          ["◉", "✓", "◇", "▣", "↗", "⌂"][index % 6] +
          '</span><span class="metric-arrow" aria-hidden="true">↗</span></div><div class="metric-label">' +
          escape(card.label) + '</div><div class="metric-value">' + escape(card.amount ?? number(card.value)) +
          '</div><div class="metric-definition">' + escape(card.definition) + '</div></div>',
        ).join('') + '</div>' +
        '<div class="dashboard-main-grid"><div class="card visual-card"><div class="card-heading"><div><div class="eyebrow">Conversion snapshot</div><h2>People & tickets</h2></div><span class="card-icon" aria-hidden="true">◔</span></div>' +
        visual('Verified registrations', verified, registrations, verifiedShare, 'blue', 'Verified accounts among new registrations in this period.') +
        visual('Tickets redeemed', redeemed, tickets, redeemedShare, 'pink', 'Tickets created in this period that are currently marked used.') +
        '<p class="chart-note">These are shares of recorded counts, not a time-series forecast.</p></div>' +
        '<div class="card workspace-card"><div class="card-heading"><div><div class="eyebrow">Move to a workspace</div><h2>Team shortcuts</h2></div><span class="card-icon" aria-hidden="true">↗</span></div>' +
        (quickLinks.length ? quickLinks.map(([id, , label, description, icon]) =>
          '<button class="workspace-link" data-shortcut="' + id + '"><span class="workspace-link-icon" aria-hidden="true">' + icon + '</span><span><strong>' + label + '</strong><small>' + description + '</small></span><span aria-hidden="true">→</span></button>',
        ).join('') : '<p class="muted">Your role has no additional workspaces assigned.</p>') +
        '</div></div>' +
        '<div id="finance-overview"></div>' + usdActivityMarkup(result.usd, true) + '<div id="usd-overview"></div>' +
        '<div class="dashboard-bottom-grid"><div class="card"><div class="card-heading"><div><div class="eyebrow">Data coverage</div><h2>About this view</h2></div></div><p class="muted">' + escape(result.coverage) +
        '</p><p class="small muted">Updated ' + escape(result.asOf) +
        ' · Counts are cached for up to 30 seconds.</p></div><div class="card"><div class="card-heading"><div><div class="eyebrow">Attention</div><h2>Source status</h2></div><span class="status-dot ' +
        (result.errors.length ? 'attention' : '') + '"></span></div>' +
        (result.errors.length ? result.errors.map((error) =>
          '<p class="notice error">' + escape(error.resource) + ': ' + escape(error.message) + '</p>',
        ).join('') : '<p class="muted">No source errors in the current read.</p>') +
        '</div></div>';
      $("overview").querySelectorAll("[data-shortcut]").forEach((button) =>
        (button.onclick = () => openModule(button.dataset.shortcut)),
      );
      renderFinanceOverview(result, request, treasuryResult);
      if ($("open-usd-transactions"))
        $("open-usd-transactions").onclick = () => openModule("wallets", { resource: "usdTransactions", searchField: "id" });
      if (treasuryResult) renderUsdOverview(request, result.usd?.byAccount);
    } catch (error) {
      if (request === state.request)
        $("overview").innerHTML =
          '<div class="notice error">' + escape(error.message) + "</div>";
    }
  }
  function usdActivityMarkup(summary, overview) {
    if (!summary) return "";
    if (summary.error) return '<div class="notice error">USD activity unavailable. ' + escape(summary.error) + '</div>';
    const metric = (label, value, note) =>
      '<div class="card"><div class="metric-label">' + label + '</div><div class="metric-value">' +
      escape(value) + '</div><p class="small muted">' + escape(note) + '</p></div>';
    return '<div class="section-heading"><div><div class="eyebrow">Selected period · UTC</div><h2>USD activity</h2></div>' +
      (overview ? '<button type="button" id="open-usd-transactions">View USD transactions →</button>' : '') +
      '</div><div class="metric-grid finance-primary">' +
      metric("Confirmed volume", formatAccountAmount(summary.volumeMinor, "USD"), "Wallet amounts after card fees. Transfers counted once.") +
      metric("Paid transactions", summary.paid, "Out of " + summary.count + " attempts") +
      metric("Failed transactions", summary.failed, summary.pending + " pending · " + summary.review + " for review") +
      '</div>';
  }
  async function renderUsdOverview(request, byAccount) {
    const target = $("usd-overview");
    target.innerHTML = '<div class="card"><h3>USD accounts</h3><p role="status">Loading USD balances…</p></div>';
    try {
      const { accounts, complete } = await api("accounts");
      if (request !== state.request || state.module !== "overview") return;
      const usd = accounts.filter((a) => a.currency === "USD");
      target.innerHTML = '<section class="card"><h3>USD accounts · ' + usd.length +
        (complete ? "" : " shown") + '</h3>' +
        (complete !== true ? '<p class="notice">The account list is incomplete. Refresh to check for more USD accounts.</p>'
          : !usd.length ? '<p class="muted">No USD accounts in the connected Monime Space.</p>' : "") +
        (byAccount ? '<p class="small muted">Activity follows the selected dates. A transfer appears on both accounts. Balances are current.</p>' : '') +
        usd.map((account) => {
          const activity = byAccount?.[account.id];
          return '<div class="usd-account"><div class="list-line"><strong>' + escape(account.name || account.id) +
          '</strong><span>Available now · <strong>' + escape(formatAccountAmount(account.availableMinor, "USD")) +
          '</strong></span></div>' +
          (byAccount ? '<div class="usd-account-period"><span>Selected period</span><strong>' +
            escape(formatAccountAmount(activity?.volumeMinor ?? 0, "USD")) + ' confirmed</strong><span>' +
            escape(activity?.paid ?? 0) + ' paid / ' + escape(activity?.count ?? 0) + ' attempts</span></div>' : '') +
          '<p class="small muted">Account ID: ' + escape(account.id) +
          ' · UVAN: ' + escape(account.uvan || "Not returned") +
          (account.status ? ' · Status: ' + escape(account.status) : '') +
          (account.createdAt ? ' · Created: ' + escape(readable("createdAt", account.createdAt)) : '') +
          '</p></div>';
        }).join("") + '</section>';
    } catch (error) {
      if (request !== state.request || state.module !== "overview") return;
      target.innerHTML = '<div class="notice error">USD accounts could not load. ' + escape(error.message) + '</div>';
    }
  }
  async function renderFinanceOverview(summary, request, treasuryResult = null) {
    if (!summary.finance && !summary.customerLiabilities) return;
    const card = (label, value, note) =>
      '<div class="card"><div class="metric-label">' +
      escape(label) +
      '</div><div class="metric-value">' +
      escape(value) +
      '</div><p class="small muted">' +
      escape(note) +
      "</p></div>";
    const render = (treasury) => {
      if (request !== state.request || state.module !== "overview") return;
      const f = summary.finance,
        c = summary.customerLiabilities,
        counters = treasury?.ledger?.counters || {};
      const entries = Object.entries(counters).filter(
        ([, v]) => typeof v === "number" && Number.isFinite(v),
      );
      const earnings = entries.length
        ? entries.reduce((sum, [, v]) => sum + v, 0)
        : null;
      const earnedCategories = [
        ["withdrawalFees", "Withdrawal charges"],
        ["ticketSalesFees", "Ticket commission"],
        ["raffleFees", "Raffle commission"],
        ["subscriptionRevenue", "Subscriptions"],
        ["boostRevenue", "Event promotion"],
      ];
      const maxEarned = Math.max(1, ...earnedCategories.map(([key]) => Math.max(0, Number(counters[key]) || 0)));
      const earnedChart =
        '<div class="finance-chart" role="img" aria-label="Stored all-time earnings by category">' +
        earnedCategories.map(([key, label]) =>
          '<div class="finance-chart-row"><span>' + label + '</span><div class="finance-chart-track"><span style="width:' +
          Math.round(Math.max(0, Number(counters[key]) || 0) / maxEarned * 100) +
          '%"></span></div><strong>' + leones(counters[key] ?? NaN) + '</strong></div>',
        ).join('') + '</div>';
      $("finance-overview").innerHTML =
        '<div class="section-heading"><div><div class="eyebrow">Finance workspace</div><h2>Money at a glance</h2></div><span class="section-caption">SLE · balances and recorded activity</span></div><div class="metric-grid finance-primary">' +
        card(
          "Main account · available balance",
          leones(treasury?.provider?.availableMajor ?? NaN),
          treasury?.provider?.verifiedAccountId
            ? "Monime verified · internal ledger " +
                leones(treasury.ledger.balanceMajor ?? NaN)
            : treasury?.restricted
              ? "Main account access is restricted for your role."
              : treasury
                ? "Provider balance unavailable. Internal ledger " +
                  leones(treasury.ledger?.balanceMajor ?? NaN)
                : "Connecting to the main account…",
        ) +
        card(
          "Recorded charges & commission",
          leones(earnings ?? NaN),
          "Stored treasury counters · all time · " +
            entries.length +
            " of 5 categories recorded",
        ) +
        card(
          "Funds in customer wallets",
          leones(c?.walletBalanceMajor ?? NaN),
          "Current internal balances · Hubpas excluded",
        ) +
        card(
          "Held customer funds",
          leones(c?.heldBalanceMajor ?? NaN),
          "Separate held-fund snapshot; not added to wallet total",
        ) +
        card(
          "Confirmed transaction volume",
          leones(f?.transactionVolume ?? NaN),
          "Selected period · deduplicated confirmed principal",
        ) +
        card(
          "Wallet activity records",
          f ? String(f.transactionCount ?? "—") : "—",
          "Selected period · bounded summary" +
            (summary.limited ? " · incomplete" : ""),
        ) +
        '</div><div class="two-col finance-breakdown"><div class="card"><div class="card-heading"><div><div class="eyebrow">All-time recorded income</div><h3>Where earnings come from</h3></div></div>' + earnedChart +
        '<p class="small muted">Counters are all-time accounting records, not a period profit calculation. Provider fees are not counted as our income.</p></div><div class="card"><h3>Transactions in the selected period</h3>' +
        [
          ["successfulTransactions", "Confirmed entries"],
          ["pending", "Pending"],
          ["failed", "Failed"],
          ["recordsWithUnconfirmedStatus", "Status not recorded"],
        ]
          .map(
            ([key, label]) =>
              '<div class="list-line"><span>' +
              label +
              "</span><strong>" +
              escape(f?.[key] ?? "—") +
              "</strong></div>",
          )
          .join("") +
        '<p class="small muted">' +
        escape(summary.coverage) +
        " Unknown statuses, failed payments and reversals are excluded from confirmed volume. Main account reads are cached up to 15 seconds; customer wallet totals up to 60 seconds.</p></div></div>";
    };
    if (
      !state.session.roles.some((role) =>
        ["super_admin", "finance"].includes(role),
      ) ||
      state.session.deniedResources?.includes("treasury")
    ) {
      render({ restricted: true });
      return;
    }
    render(null);
    try {
      const settled = await (treasuryResult || api("treasury").then(
        (value) => ({ value }),
        (error) => ({ error }),
      ));
      if (settled.error) throw settled.error;
      render(settled.value);
    } catch (error) {
      if (request === state.request) {
        render({ provider: {}, ledger: {} });
        $("finance-overview").insertAdjacentHTML(
          "beforeend",
          '<p class="notice">Main account: ' + escape(error.message) + "</p>",
        );
      }
    }
  }
  async function loadTreasury() {
    const session = state.session;
    const old = state.treasury;
    try {
      const result = await api("treasury");
      if (state.session !== session || state.module !== "treasury") return;
      if (
        result.provider.availableMajor == null &&
        old?.provider.availableMajor != null
      ) {
        result.provider = old.provider;
        result.stale = true;
        result.providerLastSuccess = old.providerLastSuccess || old.fetchedAt;
      }
      state.treasury = result;
      renderTreasury(result);
      if (!preview && state.session.roles.includes('super_admin') && !state.session.deniedActions?.includes('treasury.fund')) loadTreasuryFunding();
      try {
        const accounts = await api("accounts");
        if (state.session !== session || state.module !== "treasury") return;
        if (accounts.complete === false)
          $("account-selector-note").textContent = "Some accounts could not load. Refresh to retry.";
        $("main-account-select").innerHTML =
          '<option value="">Main configured account</option>' +
          accounts.accounts
            .map(
              (account) =>
                '<option value="' +
                escape(account.id) +
                '">' +
                escape((account.name || account.id) + " · " + account.currency + " · " + account.id) +
                "</option>",
            )
            .join("");
      } catch (error) {
        $("account-selector-note").textContent = error.message;
      }
    } catch (error) {
      if (state.session !== session || state.module !== "treasury") return;
      if (old) {
        old.stale = true;
        renderTreasury(old);
        $("treasury-error").textContent = error.message;
      } else
        $("treasury").innerHTML =
          '<div class="notice error">' + escape(error.message) + "</div>";
    }
  }
  async function loadTreasuryFunding() {
    const target = $('funding-transactions');
    if (!target) return;
    try {
      const selectedId = new URLSearchParams(location.search).get('funding');
      const response = await api('treasury-funding');
      if (!target.isConnected) return;
      const rows = response.transactions || [];
      target.innerHTML = '<h3>Funding transactions</h3>' + (rows.length
        ? rows.map(row => '<div class="list-line"><span><strong>' + leones(row.amountMinor / 100) + '</strong> · ' + escape(row.method === 'momo' ? 'Mobile money' : 'Card') +
            '<br><small class="muted">' + escape(row.id) + '</small></span><span>' + escape(row.status) +
            (row.status === 'pending' && row.checkoutUrl ? ' · <a href="' + escape(row.checkoutUrl) + '">Continue checkout ↗</a>' : '') + '</span></div>').join('')
        : '<p class="muted small">No main account funding requests yet.</p>');
      if (selectedId) {
        const selected = rows.find(row => row.id === selectedId);
        const message = $('funding-message');
        if (message) message.textContent = selected?.status === 'completed'
          ? 'Monime confirmed the payment. The transaction is recorded below.'
          : selected ? 'Payment status: ' + selected.status + '. Refresh this page to check again.'
            : 'Payment return received. Refresh funding transactions to verify its status.';
        history.replaceState(null, '', '/admin.html');
      }
    } catch (error) {
      if (target.isConnected) target.textContent = error.message;
    }
  }
  function renderTreasury(result) {
    const provider = result.provider;
    const balanceRows = [
      ["Provider available", provider.availableMajor],
      ["Internal treasury ledger", result.ledger.balanceMajor],
    ].filter(([, value]) => Number.isFinite(value) && value >= 0);
    const balanceScale = Math.max(1, ...balanceRows.map(([, value]) => value));
    const balanceChart = '<div class="card treasury-comparison"><div class="card-heading"><div><div class="eyebrow">Balance overview</div><h3>Two accounting views</h3></div></div><div class="insight-bars">' +
      balanceRows.map(([label, value]) => '<div class="insight-bar-row"><span>' + escape(label) +
        '</span><div class="insight-bar-track"><span style="width:' + Math.round(value / balanceScale * 100) +
        '%"></span></div><strong>' + leones(value) + '</strong></div>').join('') +
      '</div><p class="small muted">Balances share a scale for comparison. They represent different sources and are not added together.</p></div>';
    const delta =
      !result.stale &&
      provider.availableMajor != null &&
      result.ledger.balanceMajor != null
        ? provider.availableMajor - result.ledger.balanceMajor
        : null;
    const fundingMarkup = !preview && state.session.roles.includes('super_admin') && !state.session.deniedResources?.includes('treasury') && !state.session.deniedActions?.includes('treasury.fund')
      ? '<div class="card treasury-funding"><div class="card-heading"><div><div class="eyebrow">MAIN ACCOUNT FUNDING</div><h2>Add funds</h2></div></div>' +
        '<p class="muted">Pay by mobile money or card through Monime. Funds go to the verified main financial account. A transaction records the request and confirmed outcome.</p>' +
        '<form id="treasury-funding-form"><div class="funding-fields"><label class="field"><span>Amount (Le)</span><input id="funding-amount" type="text" inputmode="decimal" placeholder="100.00" required></label>' +
        '<label class="field"><span>Payment method</span><select id="funding-method"><option value="momo">Mobile money</option><option value="card">Card</option></select></label></div>' +
        '<button class="primary" type="submit"' + (!result.stale && provider.verifiedAccountId ? '' : ' disabled') + '>Continue to secure payment ↗</button></form>' +
        '<p class="muted small">Payment is completed on Monime. Processing fees may affect the settled balance. No customer wallet or internal treasury ledger is credited by this action.</p>' +
        '<p id="funding-message" class="small" role="status"></p><div id="funding-transactions"><p class="muted small">Loading funding transactions…</p></div><button id="funding-refresh" type="button">Check transaction status</button></div>' : '';
    $("treasury").innerHTML =
      '<div class="finance-grid"><div class="card"><div class="eyebrow">' +
      (preview
        ? "Example provider data"
        : "Monime · " +
          (result.stale
            ? "STALE"
            : provider.verifiedAccountId
              ? "verified account"
              : "UNAVAILABLE · not verified")) +
      '</div><h2>Available balance</h2><div class="metric-value">' +
      leones(provider.availableMajor ?? NaN) +
      '</div><details class="technical-info"><summary>Provider account details</summary><div class="account-fields"><span class="code">' +
      escape(provider.verifiedAccountId || "Account not verified") +
      "</span><span>" +
      escape(provider.accountName || "") +
      '</span><span class="small muted">UVAN: ' +
      escape(provider.uvan || "Not returned") +
      '</span><span class="small muted">SLE · raw minor units: ' +
      escape(provider.availableMinor ?? "Unavailable") +
      '</span></div></details><p class="small ' +
      (result.stale ? "stale" : "muted") +
      '">Last successful provider refresh: ' +
      escape(
        provider.availableMajor != null
          ? result.providerLastSuccess || result.fetchedAt
          : "None",
      ) +
      '</p><label class="field"><span>Financial accounts · SLE and USD in configured Space</span><select id="main-account-select"><option>Loading accounts…</option></select></label><p id="account-selector-note" class="muted small">Selection changes inspection only. Payment routing is not modified.</p><div id="selected-account"></div></div><div class="card"><div class="eyebrow">Firestore · internal accounting ledger</div><h2>Treasury ledger</h2><div class="metric-value">' +
      leones(result.ledger.balanceMajor ?? NaN) +
      '</div><details class="technical-info"><summary>Ledger source</summary><p class="code">platform/treasury.balance · major SLE units</p></details><p class="muted">This is not the authoritative provider balance or a complete revenue total.</p><div class="list-line"><span>Provider minus ledger</span><strong>' +
      leones(delta ?? NaN) +
      '</strong></div><p class="muted small">Discrepancies can reflect held funds, timing or missing ledger entries. They do not authorise a balance correction.</p><p class="muted">User/host/venue wallets and held funds are separate liabilities; overlapping platform mirrors are never added here.</p></div></div>' + balanceChart + fundingMarkup + '<div class="card" style="margin-top:16px"><h2>Configuration & reconciliation</h2><div id="treasury-error" class="stale"></div>' +
      (result.configuration.warnings.length
        ? result.configuration.warnings
            .map(
              (warning) =>
                '<div class="notice error">' + escape(warning) + "</div>",
            )
            .join("")
        : '<p class="muted">' +
          (preview
            ? "Example only: no live configuration was checked."
            : "No conflicting account IDs in this response.") +
          "</p>") +
      (result.configuration.notes || [])
        .map((note) => '<p class="notice">' + escape(note) + "</p>")
        .join("") +
      "<h3>Recorded treasury counters · all time</h3>" +
      Object.entries(result.ledger.counters || {})
        .map(
          ([key, value]) =>
            '<div class="list-line"><span>' +
            escape(titleCase(key)) +
            "</span><strong>" +
            leones(value ?? NaN) +
            "</strong></div>",
        )
        .join("") +
      '<p class="small muted">Counters are separate accounting fields, not amounts to add to the available balance.</p>' +
      result.configuration.references
        .map(
          (ref) =>
            '<div class="list-line"><span class="code">' +
            escape(ref.source) +
            '</span><span class="code">' +
            escape(ref.id) +
            "</span></div>",
        )
        .join("") +
      '<p class="small muted">Retries, refunds, payment routing changes and held-fund releases require an approved server reconciliation workflow.</p></div>';
    const fundingForm = $('treasury-funding-form');
    if ($('funding-refresh')) $('funding-refresh').onclick = loadTreasuryFunding;
    if (fundingForm) fundingForm.onsubmit = async event => {
      event.preventDefault();
      const button = fundingForm.querySelector('button');
      const message = $('funding-message');
      button.disabled = true;
      message.textContent = 'Preparing secure checkout…';
      try {
        const transaction = await api('treasury-funding', new URLSearchParams(), 'POST', {
          requestId: crypto.randomUUID(), amount: $('funding-amount').value.trim(), method: $('funding-method').value,
        });
        if (!transaction.checkoutUrl) throw new Error('Checkout link is unavailable. Review the funding transaction before trying again.');
        location.assign(transaction.checkoutUrl);
      } catch (error) {
        message.textContent = error.message;
        button.disabled = false;
        loadTreasuryFunding();
      }
    };
    $("main-account-select").onchange = async () => {
      const id = $("main-account-select").value;
      if (!id) {
        $("selected-account").innerHTML = "";
        return;
      }
      try {
        const account = await api("account", new URLSearchParams({ id }));
        $("selected-account").innerHTML =
          "<p>" +
          escape(account.name || account.id) +
          " · " +
          escape(account.uvan || "UVAN not returned") +
          "</p><strong>" +
          escape(formatAccountAmount(account.availableMinor, account.currency)) +
          '</strong><p class="small muted">' +
          'Currency: ' + escape(account.currency) + ' · account ID: ' + escape(account.id) +
          ' · status: ' + escape(account.status || "Not returned") +
          ' · raw minor units: ' + escape(account.availableMinor) + ' · ' +
          escape(account.environment) +
          " · inspected " +
          escape(account.verifiedAt) +
          " · routing unchanged</p>";
      } catch (error) {
        $("selected-account").textContent = error.message;
      }
    };
  }
  let eventsRequest = 0;
  let managedEventCursor = null;
  let managedEventPages = [null];
  let managedEventBusy = false;
  const managedFilters = () => {
    const params = new URLSearchParams();
    for (const [field, id] of [
      ["search", "event-manage-search"], ["id", "event-manage-id"],
      ["host", "event-manage-host"], ["status", "event-manage-status"],
      ["from", "event-manage-from"], ["to", "event-manage-to"],
    ]) if ($(id).value.trim()) params.set(field, $(id).value.trim());
    return params;
  };
  async function loadManagedEvents(cursor = null) {
    if (!state.session?.resources.includes("events")) return;
    const params = managedFilters();
    if (cursor) params.set("cursor", cursor);
    $("event-manage-message").textContent = "Loading events…";
    try {
      const result = await api("event-management", params);
      managedEventCursor = result.cursor;
      $("event-manage-list").innerHTML = result.rows.length
        ? '<table><thead><tr><th>Event</th><th>Host</th><th>Date</th><th>Publication</th><th>Visibility</th><th>Access</th><th>Sales</th><th>Boost</th><th></th></tr></thead><tbody>' +
          result.rows.map((row, index) => {
            const d = row.data;
            const access = [d.interactiveFeatures?.ticketsEnabled && "Tickets", d.interactiveFeatures?.tablesEnabled && "Tables", d.interactiveFeatures?.raffleEnabled && "Raffle", d.interactiveFeatures?.donationsEnabled && "Donations", d.interactiveFeatures?.votesEnabled && "Votes", d.interactiveFeatures?.rsvpEnabled && "RSVP"].filter(Boolean).join(", ") || "—";
            const sold = Array.isArray(d.ticketTiers) ? d.ticketTiers.reduce((sum, tier) => sum + (Number(tier.sold) || 0), 0) : 0;
            const gross = Array.isArray(d.ticketTiers) ? d.ticketTiers.reduce((sum, tier) => sum + (Number(tier.sold) || 0) * (Number(tier.price) || 0), 0) : 0;
            return '<tr><td><strong>' + escape(d.title || "Untitled event") + '</strong><span class="customer-contact">' + escape(row.id) + '</span></td><td>' + escape(d.hostName || d.hostId || "—") + '</td><td>' + escape(readable("dateTime", d.dateTime)) + '</td><td>' + badge(d.status) + '</td><td>' + badge(d.publicVisibility || "visible") + '</td><td>' + escape(access) + '</td><td>' + sold + ' <span class="customer-contact">Le ' + escape(gross.toFixed(2)) + ' tier estimate</span></td><td>' + escape(d.boostStatus || "none") + '</td><td><button type="button" data-manage-event="' + index + '">Manage →</button></td></tr>';
          }).join("") + '</tbody></table>'
        : '<div class="empty">No events match these filters.</div>';
      $("event-manage-list").querySelectorAll("[data-manage-event]").forEach(button => {
        button.onclick = () => openManagedEvent(result.rows[Number(button.dataset.manageEvent)].id);
      });
      $("event-manage-message").textContent = result.limited ? "More events available. Continue to the next page." : result.rows.length + " events on this page.";
      $("event-manage-next").disabled = !managedEventCursor;
      $("event-manage-previous").disabled = managedEventPages.length < 2;
    } catch (error) {
      $("event-manage-message").textContent = error.message;
    }
  }
  $("event-management-filter").onsubmit = event => {
    event.preventDefault(); managedEventPages = [null]; loadManagedEvents();
  };
  $("event-manage-next").onclick = () => {
    if (!managedEventCursor) return;
    managedEventPages.push(managedEventCursor);
    loadManagedEvents(managedEventCursor);
  };
  $("event-manage-previous").onclick = () => {
    if (managedEventPages.length < 2) return;
    managedEventPages.pop();
    loadManagedEvents(managedEventPages.at(-1));
  };
  const managedRows = (title, rows, fields) => '<div class="event-management-group"><h3>' + escape(title) + '</h3>' + (rows.length
    ? '<div class="event-management-items">' + rows.map(row => '<div><strong>' + escape(row.id) + '</strong><span>' + escape(fields.map(field => row.data[field] ?? "").filter(Boolean).join(" · ")) + '</span></div>').join("") + '</div>'
    : '<p class="muted small">No records in this sample.</p>') + '</div>';
  async function showEventCharges(content, id, title) {
    const section = document.createElement("section");
    section.className = "event-management-group";
    content.replaceChildren(section);
    section.textContent = "Loading charges…";
    const reload = () => showEventCharges(content, id, title);
    const fields = [["ticketRateBps", "Ticket"], ["tableRateBps", "Table"]];
    function render(saved, message = "") {
      if (!section.isConnected) return;
      const inherited = saved.source + (saved.fallbackBps === null ? "" : " · " + saved.fallbackBps / 100 + "%");
      const describe = value => value === null ? inherited : value / 100 + "%";
      section.innerHTML = `
        <h3>Ticket &amp; table charges</h3>
        <p class="muted">Set Hubpas commission for new purchases at this event. Leave a field blank to use the default, or enter 0 to waive that charge. Existing orders and other sales stay unchanged.</p>
        <form class="event-charge-form">
          ${fields.map(([key, label]) => `
            <div class="event-charge-rate">
              <label class="field"><span>${label} charge (%)</span>
                <input name="${key}" type="text" inputmode="decimal" maxlength="6" autocomplete="off"
                  value="${saved[key] === null ? "" : saved[key] / 100}" placeholder="${escape(inherited)}" />
              </label>
              <small>Saved · ${escape(describe(saved[key]))}</small>
              <output class="muted small"></output>
              <button type="button" aria-label="Reset ${label.toLowerCase()} charge to default">Use default</button>
            </div>`).join("")}
          <label class="field"><span>Reason for the change</span>
            <textarea name="reason" rows="2" required minlength="10" maxlength="500" placeholder="Enter at least 10 characters for the audit log"></textarea>
          </label>
          <div class="event-charge-actions">
            <button type="submit" class="primary" disabled>Save charges</button>
            <button type="button" data-reload>Reload charges</button>
          </div>
          <p class="muted small" role="status"></p>
        </form>`;
      const form = section.querySelector("form");
      const feedback = form.querySelector('[role="status"]');
      const submit = form.querySelector('[type="submit"]');
      const reason = form.elements.namedItem("reason");
      const rates = {};
      const refresh = () => {
        let valid = true;
        for (const [key] of fields) {
          const input = form.elements.namedItem(key);
          const value = input.value.trim();
          const rate = value === "" ? null : Math.round(Number(value) * 100);
          const invalid = value !== "" && (!/^(?:\d{1,3}(?:\.\d{1,2})?|\.\d{1,2})$/.test(value) || rate > 10000);
          const error = invalid ? "Enter 0–100 with up to two decimal places." : "";
          input.setCustomValidity(error);
          valid = valid && !invalid;
          rates[key] = rate;
          const box = input.closest(".event-charge-rate");
          box.querySelector("button").disabled = !value;
          box.querySelector("output").textContent = error || (rate === null ? "Default · " + inherited :
            "On Le 100, Hubpas receives " + leones(rate / 100) + " and the host receives " + leones(100 - rate / 100) + ".");
        }
        feedback.textContent = "";
        submit.disabled = !valid || reason.value.trim().length < 10 || fields.every(([key]) => rates[key] === saved[key]);
      };
      form.oninput = refresh;
      form.querySelector("[data-reload]").onclick = reload;
      form.querySelectorAll(".event-charge-rate button").forEach(button => {
        button.onclick = () => {
          const input = button.parentElement.querySelector("input");
          input.value = "";
          refresh();
          input.focus();
        };
      });
      refresh();
      feedback.textContent = message;
      form.onsubmit = async event => {
        event.preventDefault();
        if (managedEventBusy) return;
        refresh();
        if (submit.disabled || !window.confirm("Save charges for " + (title || id) + "?\nTickets · " +
          describe(rates.ticketRateBps) + "\nTables · " + describe(rates.tableRateBps))) return;
        managedEventBusy = true;
        for (const control of form.elements) control.disabled = true;
        feedback.textContent = "Saving charges…";
        try {
          const result = await api("event-charges", new URLSearchParams(), "POST", {
            id, ...rates, revision: saved.revision, reason: reason.value.trim(), requestId: crypto.randomUUID(),
          });
          render(result, "Charges saved for new purchases.");
        } catch (error) {
          for (const control of form.elements) control.disabled = false;
          refresh();
          feedback.textContent = error.message;
        } finally { managedEventBusy = false; }
      };
    }
    try { render(await api("event-charges", new URLSearchParams({ id }))); }
    catch (error) {
      section.innerHTML = '<p role="alert"></p><button type="button">Reload charges</button>';
      section.querySelector("p").textContent = error.message;
      section.querySelector("button").onclick = reload;
    }
  }
  let eventDetailRequest = 0;
  async function openManagedEvent(id) {
    const request = ++eventDetailRequest;
    const panel = $("event-management-detail");
    panel.hidden = false;
    panel.innerHTML = '<p class="muted">Loading event details…</p>';
    try {
      const detail = await api("event-management-detail", new URLSearchParams({ id }));
      if (request !== eventDetailRequest) return;
      state.managedEvent = detail;
      const d = detail.data;
      const canEdit = !preview && state.session.eventManagementEnabled === true;
      const canScan = canEdit && !state.session.deniedActions?.includes("event.scan");
      const canNotify = canEdit && !state.session.deniedActions?.includes("event.notify");
      const canBoost = canEdit && !state.session.deniedActions?.includes("event.boost");
      const canConfigure = canEdit && !state.session.deniedActions?.includes("event.configure");
      const canManageVenuePartner = !preview && state.session.roles.includes("super_admin") && !state.session.deniedResources?.includes("events") && !state.session.deniedActions?.includes("venue.partner");
      const detailFields = ["title", "shortDescription", "description", "dateTime", "endDateTime", "location", "district", "fullAddress", "venueName", "category", "image", "promoVideo", "capacity"];
      const tiers = Array.isArray(d.ticketTiers) ? d.ticketTiers : [];
      const soldCount = tiers.reduce((sum, tier) => sum + (Number(tier.sold) || 0), 0);
      const tierById = new Map(tiers.map(tier => [String(tier.id || tier.name), tier]));
      const sales = detail.salesReport;
      const financeSummary = sales && !sales.unavailable
        ? '<div class="event-management-stats"><div><small>Settled gross sales</small><strong>' + escape(leones(sales.gross)) + '</strong></div><div><small>Recorded charges</small><strong>' + escape(leones(sales.charges)) + '</strong></div><div><small>Host net</small><strong>' + escape(leones(sales.hostNet)) + '</strong></div><div><small>Settled tickets</small><strong>' + escape(sales.quantity) + '</strong></div><div><small>Pending sales</small><strong>' + escape(sales.pending) + '</strong></div></div><p class="muted small">' + (sales.limited ? 'Financial totals cover the first 10,000 matching transactions. More records exist.' : 'Totals come from recorded settled ticket-sale transactions. Legacy sales without event-linked ledger entries may be absent.') + '</p>'
        : '<p class="muted small">Ticket-sale ledger totals are unavailable for this role or event. Tier prices and sold counts remain visible.</p>';
      const tierSummary = '<div class="event-management-group"><h3>Tickets and tables</h3><p class="muted small">Sold counts come from the event inventory. Remaining stock reflects the current tier values.</p>' + (tiers.length ? '<div class="event-ticket-table-wrap"><table class="event-ticket-table"><thead><tr><th>Access</th><th>Type</th><th>Price</th><th>Sold</th><th>Remaining</th></tr></thead><tbody>' + tiers.map(tier => '<tr><td><strong>' + escape(tier.name || 'Untitled') + '</strong></td><td>' + escape(tier.type || 'ticket') + '</td><td>' + escape(leones(Number(tier.price) || 0)) + '</td><td>' + escape(Number(tier.sold) || 0) + '</td><td>' + escape(Number(tier.quantity) || 0) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">No ticket tiers have been set up.</p>') + '</div>';
      panel.innerHTML = '<div class="section-heading"><div><div class="eyebrow">Event operations · ' + escape(id) + '</div><h2>' + escape(d.title || "Untitled event") + '</h2><p class="muted">Hosted by ' + escape(d.hostName || d.hostId || "Unknown host") + ' · ' + escape(d.status || "unknown") + ' · Public visibility: <strong>' + escape(d.publicVisibility || "visible") + '</strong></p><a href="/event.html?id=' + encodeURIComponent(id) + '" target="_blank" rel="noopener">View public page ↗</a></div><button id="managed-event-close" type="button">Close</button></div>' +
        '<div class="event-management-stats"><div><small>Views</small><strong>' + escape(d.views || 0) + '</strong></div><div><small>Going</small><strong>' + escape(d.goingCount || 0) + '</strong></div><div><small>RSVPs</small><strong>' + escape(d.rsvpCount || 0) + '</strong></div><div><small>Tickets sold</small><strong>' + escape(soldCount) + '</strong></div><div><small>Boost campaigns</small><strong>' + detail.boosts.length + '</strong></div></div>' +
        '<div class="event-management-tabs"><button type="button" data-event-tab="details">Event details</button><button type="button" data-event-tab="access">Access</button><button type="button" data-event-tab="tickets">Tickets</button>' + (canManageVenuePartner ? '<button type="button" data-event-tab="partner">Venue partner</button>' : '') + '<button type="button" data-event-tab="lists">Access lists</button><button type="button" data-event-tab="analytics">Analytics & revenue</button><button type="button" data-event-tab="boosts">Boosts</button><button type="button" data-event-tab="notifications">Notifications</button><button type="button" data-event-tab="audit">Audit</button></div>' +
        '<div id="managed-event-tab"></div><p class="muted small">Lists show up to 50 recent matching records each; audit shows up to 100. Use the linked workspace records for deeper investigation.</p><p id="managed-event-feedback" class="muted small" role="status"></p>';
      if (!preview && state.session.canManageCharges) {
        panel.querySelector('[data-event-tab="access"]').insertAdjacentHTML("beforebegin",
          '<button type="button" data-event-tab="charges">Ticket &amp; table charges</button>');
      }
      $("managed-event-close").onclick = () => { panel.hidden = true; state.managedEvent = null; };
      const showTickets = async after => {
        const content = $("managed-event-tab");
        content.innerHTML = '<p class="muted">Loading tickets…</p>';
        try {
          const page = await api("event-management-tickets", new URLSearchParams({ id, ...(after ? { after } : {}) }));
          if (state.managedEvent !== detail || !panel.querySelector('[data-event-tab="tickets"].active')) return;
          content.innerHTML = '<div class="event-management-group"><h3>Issued tickets</h3><p class="muted small">50 tickets per page. Purchaser phone numbers are masked in the admin workspace. QR codes are available to the owner only.</p>' +
            (page.tickets.length ? '<div class="event-ticket-table-wrap"><table class="event-ticket-table"><thead><tr><th>Ticket</th><th>Name on ticket</th><th>Purchaser</th><th>Price</th><th>Status</th><th>QR</th></tr></thead><tbody>' + page.tickets.map((row, index) => {
              const t = row.data, tier = tierById.get(String(t.ticketTierId || ''));
              return '<tr><td><strong>' + escape(t.ticketName || tier?.name || 'Ticket') + '</strong><small>' + escape(t.ticketNumber || row.id) + '</small></td><td>' + escape(t.attendeeName || t.guestBuyerName || 'Not recorded') + '</td><td>' + escape(t.guestBuyerName || t.userId || 'Not recorded') + '<small>' + escape(t.guestPhone || '') + '</small></td><td>' + escape(leones(Number(t.price) || 0)) + '</td><td>' + badge(t.status || 'unknown') + '</td><td>' + (t.qrAvailable && state.session.roles.includes('super_admin') ? '<button type="button" data-ticket-qr="' + index + '">View QR</button>' : '—') + '</td></tr>';
            }).join('') + '</tbody></table></div>' : '<p class="muted">No tickets issued for this event.</p>') +
            (page.nextAfter ? '<button type="button" id="managed-ticket-next">Next 50 tickets →</button>' : '') + '<div id="managed-ticket-qr-preview" class="event-ticket-qr-preview" hidden></div></div>';
          if (page.nextAfter) $("managed-ticket-next").onclick = () => showTickets(page.nextAfter);
          content.querySelectorAll('[data-ticket-qr]').forEach(button => button.onclick = async () => {
            const row = page.tickets[Number(button.dataset.ticketQr)];
            const preview = $("managed-ticket-qr-preview");
            preview.hidden = false;
            preview.textContent = 'Loading QR code…';
            try {
              const qr = await api('event-management-ticket-qr', new URLSearchParams({ id, ticketId: row.id }));
              preview.innerHTML = '<strong>' + escape(row.data.ticketNumber || row.id) + '</strong><img alt="Ticket QR code" src="' + escape(qr.image) + '" /><code>' + escape(qr.code) + '</code>';
            } catch (error) { preview.textContent = error.message; }
          });
        } catch (error) { content.textContent = error.message; }
      };
      const renderTab = tab => {
        const content = $("managed-event-tab");
        panel.querySelectorAll("[data-event-tab]").forEach(button => button.classList.toggle("active", button.dataset.eventTab === tab));
        if (tab === "charges") return showEventCharges(content, id, d.title);
        if (tab === "details") {
          content.innerHTML = tierSummary + '<div class="event-management-group"><h3>Ticket finances</h3>' + financeSummary + '</div>' + '<div class="event-management-group"><h3>Public discovery</h3><p>Current visibility: <strong>' + escape(d.publicVisibility || "visible") + '</strong>. Tickets and payment records remain intact.</p>' + (canEdit ? '<div class="detail-actions"><button data-visibility="hidden">Hide event</button><button data-visibility="visible">Restore publicly</button><button data-visibility="removed">Remove from discovery</button></div>' : '') + '</div>' +
            '<form id="managed-detail-form" class="event-management-form"><h3>Edit event</h3>' + detailFields.map(field => '<label class="field"><span>' + escape(fieldLabel(field)) + '</span>' + (field === "description" ? '<textarea name="' + field + '" rows="4">' + escape(d[field] || "") + '</textarea>' : '<input name="' + field + '" value="' + escape(d[field] ?? "") + '" />') + '</label>').join("") + (canEdit ? '<button type="submit">Save event details</button>' : '') + '</form>' +
            managedRows("Co-hosts", (d.coHosts || []).map((item, index) => ({ id: item.userId || String(index), data: item })), ["status"]) + (canEdit ? '<form id="managed-cohost-form" class="event-management-form"><label class="field"><span>Co-host UID to add or remove</span><input name="uid" required /></label>' + ["canEditEvent", "canManageTickets", "canViewAnalytics", "scanTickets", "canManageRevenue", "canSendNotifications"].map(key => '<label class="field"><span>' + escape(fieldLabel(key)) + '</span><input type="checkbox" name="' + key + '" /></label>').join("") + '<div class="detail-actions"><button type="submit" name="operation" value="add">Add co-host</button><button type="submit" name="operation" value="remove">Remove co-host</button></div></form>' : '');
          content.querySelectorAll("[data-visibility]").forEach(button => button.onclick = () => submitManagedAction(id, "visibility", button.dataset.visibility, "Change public visibility to " + button.dataset.visibility));
          if (canEdit) {
            $("managed-detail-form").onsubmit = event => { event.preventDefault(); const patch = Object.fromEntries(new FormData(event.currentTarget).entries()); if (patch.capacity) patch.capacity = Number(patch.capacity); submitManagedAction(id, "details", patch, "Save event details"); };
            $("managed-cohost-form").onsubmit = event => { event.preventDefault(); const form = event.currentTarget, uid = form.elements.namedItem("uid").value.trim(), operation = event.submitter?.value; let next = [...(d.coHosts || [])].filter(item => item.userId !== uid); if (operation === "add") { const permissions = Object.fromEntries(["canEditEvent", "canManageTickets", "canViewAnalytics", "scanTickets", "canManageRevenue", "canSendNotifications"].map(key => [key, form.elements.namedItem(key).checked])); next.push({ userId: uid, status: "pending", permissions }); } submitManagedAction(id, "cohosts", next, operation === "add" ? "Add co-host" : "Remove co-host"); };
          }
        } else if (tab === "tickets") {
          void showTickets();
        } else if (tab === "partner" && canManageVenuePartner) {
          const agreement = detail.venuePartnerAgreement || {};
          const eligible = (d.coHosts || []).filter(item => item.status === "accepted" && item.permissions?.venuePartner === true);
          content.innerHTML = '<div class="event-management-group"><h3>Venue partner share</h3><p class="muted small">Private platform agreement. The percentage applies only to Hubpas ticket commission on future settled sales. The host payout is unchanged.</p>' +
            '<p>Current setting: <strong>' + (agreement.active ? escape((Number(agreement.shareBps) / 100).toFixed(2) + '% to ' + agreement.partnerUid) : 'Off') + '</strong></p></div>' +
            '<form id="managed-partner-form" class="event-management-form"><label class="field"><span>Venue partner</span><select name="partnerUid" required><option value="">Choose an accepted venue partner</option>' + eligible.map(item => '<option value="' + escape(item.userId) + '" ' + (agreement.partnerUid === item.userId ? 'selected' : '') + '>' + escape(item.userId) + '</option>').join('') + '</select></label><label class="field"><span>Share of Hubpas ticket commission (%)</span><input name="sharePercent" type="number" min="0.01" max="100" step="0.01" value="' + escape(agreement.shareBps ? (Number(agreement.shareBps) / 100).toFixed(2) : '') + '" /></label><div class="detail-actions"><button type="submit" name="operation" value="enable" ' + (!eligible.length ? 'disabled' : '') + '>Save agreement</button><button type="submit" name="operation" value="disable">Turn off</button></div></form>' +
            (!eligible.length ? '<p class="muted small">The host must first invite a venue partner and the account must accept. Venue partner access gives no event management permissions.</p>' : '');
          $("managed-partner-form").onsubmit = async event => {
            event.preventDefault(); if (managedEventBusy) return;
            const form = event.currentTarget, active = event.submitter?.value !== "disable";
            const value = { active, partnerUid: form.elements.namedItem("partnerUid").value, sharePercent: Number(form.elements.namedItem("sharePercent").value) };
            const reason = window.prompt("Reason for changing this venue partner agreement (at least 10 characters):");
            if (reason === null || !window.confirm((active ? "Save" : "Turn off") + " this private venue partner agreement?")) return;
            managedEventBusy = true;
            try { await api("event-venue-partner", new URLSearchParams(), "POST", { id, value, reason, requestId: crypto.randomUUID() }); await openManagedEvent(id); $("managed-event-feedback").textContent = "Venue partner agreement saved and audited."; }
            catch (error) { $("managed-event-feedback").textContent = error.message; }
            finally { managedEventBusy = false; }
          };
        } else if (tab === "access") {
          const features = d.interactiveFeatures || {};
          content.innerHTML = '<div class="event-management-group"><h3>Access setup</h3><p class="muted small">Paid access history and sold counts are protected by the server.</p><div class="event-management-stats">' + ["ticketsEnabled", "tablesEnabled", "raffleEnabled", "donationsEnabled", "votesEnabled", "rsvpEnabled", "inviteEnabled", "itemsEnabled"].map(key => '<div><small>' + escape(fieldLabel(key)) + '</small><strong>' + (features[key] ? "On" : "Off") + '</strong></div>').join("") + '</div></div>' + managedRows("Ticket and table tiers", (d.ticketTiers || []).map((tier, index) => ({ id: tier.name || String(index), data: tier })), ["type", "price", "quantity", "sold"]) + managedRows("Donation tiers", (d.donationTiers || []).map((tier, index) => ({ id: tier.name || String(index), data: tier })), ["amount"]) + '<form id="managed-access-form" class="event-management-form"><h3>Configure access</h3>' + ["ticketsEnabled", "tablesEnabled", "raffleEnabled", "donationsEnabled", "votesEnabled", "rsvpEnabled", "inviteEnabled", "itemsEnabled"].map(key => '<label class="field"><span>' + escape(fieldLabel(key)) + '</span><input type="checkbox" name="' + key + '" ' + (features[key] ? 'checked' : '') + ' /></label>').join("") + (canEdit ? '<button type="submit">Save access setup</button>' : '') + '</form>' + (canEdit ? '<form id="managed-tier-form" class="event-management-form"><h3>Add ticket or table tier</h3><label class="field"><span>Type</span><select name="type"><option value="ticket">Ticket</option><option value="table">Table</option></select></label><label class="field"><span>Name</span><input name="name" required maxlength="100" /></label><label class="field"><span>Price (SLE)</span><input name="price" type="number" min="0" step="0.01" required /></label><label class="field"><span>Quantity</span><input name="quantity" type="number" min="1" step="1" required /></label><label class="field"><span>Seats per table</span><input name="tableCapacity" type="number" min="1" step="1" /></label><button type="submit">Add access tier</button></form><form id="managed-donation-form" class="event-management-form"><h3>Add donation tier</h3><label class="field"><span>Name</span><input name="name" required maxlength="100" /></label><label class="field"><span>Amount (SLE)</span><input name="amount" type="number" min="0.01" step="0.01" required /></label><button type="submit">Add donation tier</button></form>' : '');
          if (canEdit) {
            $("managed-access-form").onsubmit = event => { event.preventDefault(); const form = event.currentTarget, next = {}; for (const key of ["ticketsEnabled", "tablesEnabled", "raffleEnabled", "donationsEnabled", "votesEnabled", "rsvpEnabled", "inviteEnabled", "itemsEnabled"]) next[key] = form.elements[key].checked; submitManagedAction(id, "access", { interactiveFeatures: next }, "Save access setup"); };
            $("managed-tier-form").onsubmit = event => { event.preventDefault(); const form = event.currentTarget, type = form.elements.namedItem("type").value; const tier = { id: crypto.randomUUID(), name: form.elements.namedItem("name").value.trim(), type, price: Number(form.elements.namedItem("price").value), quantity: Number(form.elements.namedItem("quantity").value) }; if (type === "table") tier.tableCapacity = Number(form.elements.namedItem("tableCapacity").value) || 1; const existing = (d.ticketTiers || []).map(({ sold, ...rest }) => rest); submitManagedAction(id, "access", { ticketTiers: [...existing, tier] }, "Add access tier"); };
            $("managed-donation-form").onsubmit = event => { event.preventDefault(); const form = event.currentTarget; const tier = { id: crypto.randomUUID(), name: form.elements.namedItem("name").value.trim(), amount: Number(form.elements.namedItem("amount").value), isOpenAmount: false }; submitManagedAction(id, "access", { donationTiers: [...(d.donationTiers || []), tier] }, "Add donation tier"); };
          }
          content.insertAdjacentHTML("beforeend", managedRows("Vendor slots", (d.vendorSlots || []).map(slot => ({ id: slot.name || slot.id, data: slot })), ["price", "quantity", "sold"]) + managedRows("Sponsors", (d.sponsors || []).map((sponsor, index) => ({ id: sponsor.name || sponsor.id || String(index), data: sponsor })), ["status"]));
          if (canConfigure) {
            const config = '<form id="managed-raffle-form" class="event-management-form"><h3>Free raffle</h3><label class="field"><span>Title</span><input name="title" required /></label><label class="field"><span>Prize</span><input name="prize" required /></label><label class="field"><span>Total entries</span><input name="totalTickets" type="number" min="1" required /></label><label class="field"><span>Draw date and time</span><input name="drawDateTime" type="datetime-local" required /></label><button type="submit">Save raffle</button></form>' +
              '<form id="managed-poll-form" class="event-management-form"><h3>Add a free vote</h3><label class="field"><span>Question</span><input name="question" required /></label><label class="field"><span>Options, one per line</span><textarea name="options" rows="4" required></textarea></label><button type="submit">Add vote</button></form>' +
              '<form id="managed-donation-campaign-form" class="event-management-form"><h3>Donation campaign</h3><label class="field"><span>Title</span><input name="title" required /></label><label class="field"><span>Goal (SLE)</span><input name="goalAmount" type="number" min="0.01" step="0.01" required /></label><label class="field"><span>Description</span><textarea name="description" rows="3"></textarea></label><button type="submit">Save campaign</button></form>' +
              '<form id="managed-rsvp-form" class="event-management-form"><h3>RSVP settings</h3><label class="field"><span>Enable RSVPs</span><input name="enabled" type="checkbox" /></label><label class="field"><span>Allow maybe responses</span><input name="collectMaybe" type="checkbox" /></label><label class="field"><span>Deadline</span><input name="deadline" type="datetime-local" /></label><label class="field"><span>Maximum attendees</span><input name="maxAttendees" type="number" min="1" required /></label><button type="submit">Save RSVPs</button></form>' +
              '<form id="managed-vendor-form" class="event-management-form"><h3>Add vendor slot</h3><label class="field"><span>Name</span><input name="name" required /></label><label class="field"><span>Price (SLE)</span><input name="price" type="number" min="0" step="0.01" required /></label><label class="field"><span>Quantity</span><input name="quantity" type="number" min="1" required /></label><label class="field"><span>Description</span><textarea name="description" rows="3"></textarea></label><button type="submit">Add vendor slot</button></form>' +
              '<form id="managed-sponsor-form" class="event-management-form"><h3>Sponsor availability</h3><label class="field"><span>Seeking sponsors</span><input name="enabled" type="checkbox" /></label><button type="submit">Save sponsor setting</button></form>';
            content.insertAdjacentHTML("beforeend", config);
            const field = (form, name) => form.elements.namedItem(name);
            const submit = (formId, kind, build) => { $(formId).onsubmit = event => { event.preventDefault(); submitManagedFeature(id, kind, build(event.currentTarget)); }; };
            const raffle = features.raffle || {};
            for (const key of ["title", "prize", "totalTickets", "drawDateTime"]) if (raffle[key] != null) field($("managed-raffle-form"), key).value = key === "drawDateTime" ? String(raffle[key]).slice(0, 16) : raffle[key];
            submit("managed-raffle-form", "raffle", form => ({ title: field(form, "title").value, prize: field(form, "prize").value, totalTickets: Number(field(form, "totalTickets").value), drawDateTime: new Date(field(form, "drawDateTime").value).toISOString() }));
            submit("managed-poll-form", "poll", form => ({ question: field(form, "question").value, options: field(form, "options").value.split("\n").map(option => option.trim()).filter(Boolean) }));
            const campaign = features.donationCampaign || {};
            for (const key of ["title", "description", "goalAmount"]) if (campaign[key] != null) field($("managed-donation-campaign-form"), key).value = campaign[key];
            submit("managed-donation-campaign-form", "donationCampaign", form => ({ title: field(form, "title").value, description: field(form, "description").value, goalAmount: Number(field(form, "goalAmount").value) }));
            const rsvp = features.rsvpSettings || {};
            field($("managed-rsvp-form"), "enabled").checked = rsvp.enabled === true;
            field($("managed-rsvp-form"), "collectMaybe").checked = rsvp.collectMaybe === true;
            field($("managed-rsvp-form"), "deadline").value = String(rsvp.deadline || "").slice(0, 16);
            field($("managed-rsvp-form"), "maxAttendees").value = rsvp.maxAttendees || d.capacity || 1;
            submit("managed-rsvp-form", "rsvpSettings", form => ({ enabled: field(form, "enabled").checked, collectMaybe: field(form, "collectMaybe").checked, deadline: field(form, "deadline").value ? new Date(field(form, "deadline").value).toISOString() : "", maxAttendees: Number(field(form, "maxAttendees").value) }));
            submit("managed-vendor-form", "vendorSlot", form => ({ name: field(form, "name").value, price: Number(field(form, "price").value), quantity: Number(field(form, "quantity").value), description: field(form, "description").value }));
            field($("managed-sponsor-form"), "enabled").checked = d.lookingForSponsors === true;
            submit("managed-sponsor-form", "sponsorSeeking", form => ({ enabled: field(form, "enabled").checked }));
          }
        } else if (tab === "lists") {
          content.innerHTML = (canScan ? '<form id="managed-scan-form" class="event-management-form"><h3>Scan or validate a ticket</h3><label class="field"><span>Ticket QR code</span><input type="text" name="qrCode" autocomplete="off" required /></label><label class="field"><span>Attendees for a table ticket</span><input type="number" name="paxCount" min="1" max="100" placeholder="One for a standard ticket" /></label><button type="submit">Validate entry</button></form>' : '') + managedRows("Admission tickets", detail.tickets, ["status", "ticketTierId", "usedPax", "totalPax"]) + managedRows("RSVP responses", detail.rsvps, ["status", "response"]) + managedRows("Going", detail.going, ["status"]);
          if (canScan) $("managed-scan-form").onsubmit = async event => {
            event.preventDefault();
            if (managedEventBusy) return;
            const form = event.currentTarget;
            const reason = window.prompt("Reason for validating this ticket (at least 10 characters):");
            if (reason === null || !window.confirm("Mark this ticket as used for event entry?")) return;
            managedEventBusy = true;
            try {
              const result = await api("event-ticket-scan", new URLSearchParams(), "POST", { id, qrCode: form.elements.namedItem("qrCode").value.trim(), paxCount: form.elements.namedItem("paxCount").value || null, reason, requestId: crypto.randomUUID() });
              await openManagedEvent(id);
              $("managed-event-feedback").textContent = "Ticket " + result.ticketId + " validated. " + result.usedPax + " of " + result.totalPax + " attendees checked in.";
            } catch (error) { $("managed-event-feedback").textContent = error.message; }
            finally { managedEventBusy = false; }
          };
        } else if (tab === "analytics") {
          const days = (detail.daily || []).slice(-31);
          const max = Math.max(1, ...days.map(day => Number(day.data.views) || 0));
          const tiers = d.ticketTiers || [];
          const gross = tiers.reduce((total, tier) => total + (Number(tier.sold) || 0) * (Number(tier.price) || 0), 0);
          content.innerHTML = '<div class="event-management-group"><h3>Recorded ticket sales</h3>' + financeSummary + '</div><div class="event-management-stats"><div><small>Tier sales estimate</small><strong>' + escape(leones(gross)) + '</strong></div><div><small>Tickets sold in inventory</small><strong>' + escape(soldCount) + '</strong></div><div><small>Boost campaigns</small><strong>' + detail.boosts.length + '</strong></div></div><div class="event-management-group"><h3>Daily views</h3><p class="muted small">Recent eventStatsDaily records. The tier estimate can differ from settled sales because prices, refunds, and payment methods vary.</p><div class="event-management-chart">' + days.map(day => '<div title="' + escape((day.data.date || day.id) + ': ' + (day.data.views || 0) + ' views') + '"><span style="height:' + Math.max(3, Math.round((Number(day.data.views) || 0) / max * 100)) + '%"></span><small>' + escape(String(day.data.date || day.id).slice(-5)) + '</small></div>').join("") + '</div></div>' + managedRows("Daily performance", days, ["views", "clicks", "ticketSales", "revenue"]);
        } else if (tab === "boosts") {
          content.innerHTML = managedRows("Boost campaigns", detail.boosts, ["status", "startsAt", "endsAt", "budget"]) + (canBoost && detail.boosts.length ? '<form id="managed-boost-form" class="event-management-form"><h3>Edit campaign audience</h3><label class="field"><span>Campaign</span><select name="campaignId">' + detail.boosts.map(item => '<option value="' + escape(item.id) + '">' + escape(item.id) + '</option>').join("") + '</select></label><label class="field"><span>Districts, comma separated</span><input name="districts" required /></label><label class="field"><span>Age range</span><select name="ageRange">' + ["All", "18–24", "25–34", "35–44", "45–54", "55+"].map(value => '<option>' + value + '</option>').join("") + '</select></label><label class="field"><span>Gender</span><select name="gender"><option>Both</option><option>Male</option><option>Female</option></select></label><label class="field"><span>Interests, comma separated</span><input name="interests" /></label><button type="submit">Save targeting</button></form>' : '');
          if (canBoost && detail.boosts.length) {
            const form = $("managed-boost-form");
            const fill = () => { const row = detail.boosts.find(item => item.id === form.elements.namedItem("campaignId").value); const targeting = row?.data.targeting || {}; form.elements.namedItem("districts").value = (targeting.districts || []).join(", "); form.elements.namedItem("ageRange").value = targeting.ageRange || "All"; form.elements.namedItem("gender").value = targeting.gender || "Both"; form.elements.namedItem("interests").value = (targeting.interests || []).join(", "); };
            form.elements.namedItem("campaignId").onchange = fill; fill();
            form.onsubmit = async event => { event.preventDefault(); if (managedEventBusy) return; const campaignId = form.elements.namedItem("campaignId").value; const split = name => form.elements.namedItem(name).value.split(",").map(item => item.trim()).filter(Boolean); const targeting = { districts: split("districts"), ageRange: form.elements.namedItem("ageRange").value, gender: form.elements.namedItem("gender").value, interests: split("interests") }; const reason = window.prompt("Reason for changing campaign targeting (at least 10 characters):"); if (reason === null || !window.confirm("Update the selected boost campaign audience?")) return; managedEventBusy = true; try { await api("event-boost", new URLSearchParams(), "POST", { id, campaignId, targeting, reason, requestId: crypto.randomUUID() }); await openManagedEvent(id); $("managed-event-feedback").textContent = "Boost targeting saved and audited."; } catch (error) { $("managed-event-feedback").textContent = error.message; } finally { managedEventBusy = false; } };
          }
        } else if (tab === "notifications") {
          content.innerHTML = (canNotify ? '<form id="managed-notification-form" class="event-management-form"><h3>Send event update</h3><label class="field"><span>Message</span><textarea name="message" maxlength="500" rows="4" required></textarea></label><label class="field"><span>Ticket buyers</span><input type="checkbox" name="buyers" checked /></label><label class="field"><span>RSVP responses</span><input type="checkbox" name="rsvps" /></label><button type="submit">Queue notification</button></form><p class="muted small">Messages respect each recipient’s event update preference. Delivery status is recorded separately.</p>' : '<p class="muted">Notifications are unavailable for this dashboard role or server.</p>') + managedRows("Notification delivery", detail.notifications || [], ["status", "recipientsCount", "failedCount", "createdAt"]);
          if (canNotify) $("managed-notification-form").onsubmit = async event => {
            event.preventDefault();
            if (managedEventBusy) return;
            const form = event.currentTarget;
            const message = form.elements.namedItem("message").value.trim();
            const audience = { buyers: form.elements.namedItem("buyers").checked, rsvps: form.elements.namedItem("rsvps").checked };
            const reason = window.prompt("Reason for sending this event update (at least 10 characters):");
            if (reason === null || !window.confirm("Send this message to the selected event audience?")) return;
            managedEventBusy = true;
            try {
              await api("event-notification", new URLSearchParams(), "POST", { id, message, audience, reason, requestId: crypto.randomUUID() });
              $("managed-event-feedback").textContent = "Event notification queued. Check the audit and delivery status before sending another.";
              form.reset();
            } catch (error) { $("managed-event-feedback").textContent = error.message; }
            finally { managedEventBusy = false; }
          };
        } else {
          content.innerHTML = managedRows("Administrative actions", detail.audits, ["action", "reason", "at"]) + '<button type="button" id="managed-event-all-audits">View all audit records →</button>';
          $("managed-event-all-audits").onclick = () => { $("period").value = "all"; $("custom-dates").hidden = true; openModule("operations", { resource: "adminAuditLogs", searchField: "eventId", search: id, sort: "id" }); };
        }
      };
      panel.querySelectorAll("[data-event-tab]").forEach(button => button.onclick = () => renderTab(button.dataset.eventTab));
      renderTab("details");
      panel.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) { if (request === eventDetailRequest) panel.innerHTML = '<p class="muted">' + escape(error.message) + '</p>'; }
  }
  async function submitManagedAction(id, action, value, label) {
    if (managedEventBusy) return;
    const reason = window.prompt(label + ". Enter an administrative reason (at least 10 characters):");
    if (reason === null) return;
    if (!window.confirm(label + " for this event? This action is recorded in the audit log.")) return;
    managedEventBusy = true;
    $("managed-event-feedback").textContent = "Saving…";
    try {
      await api("event-management", new URLSearchParams(), "POST", { id, action, value, reason, requestId: crypto.randomUUID() });
      await Promise.all([openManagedEvent(id), loadManagedEvents()]);
      $("managed-event-feedback").textContent = label + " saved and audited.";
    } catch (error) { $("managed-event-feedback").textContent = error.message; }
    finally { managedEventBusy = false; }
  }
  async function submitManagedFeature(id, kind, value) {
    if (managedEventBusy) return;
    const reason = window.prompt("Reason for changing " + kind + " (at least 10 characters):");
    if (reason === null || !window.confirm("Save this " + kind + " configuration for the event?")) return;
    managedEventBusy = true;
    try {
      await api("event-feature", new URLSearchParams(), "POST", { id, kind, value, reason, requestId: crypto.randomUUID() });
      await openManagedEvent(id);
      $("managed-event-feedback").textContent = "Event configuration saved and audited.";
    } catch (error) { $("managed-event-feedback").textContent = error.message; }
    finally { managedEventBusy = false; }
  }
  async function loadEvents() {
    const request = ++eventsRequest,
      session = state.session;
    try {
      const result = await api("events-insights", rangeParams());
      if (
        request !== eventsRequest ||
        session !== state.session ||
        state.module !== "events"
      )
        return;
      state.eventRows = result.rows;
      loadManagedEvents();
      $("calendar-coverage").textContent = result.limited
        ? "Limited to 120 event summaries; narrow the period."
        : "Event metadata for selected period · dateTime in UTC";
      renderCalendar();
    } catch (error) {
      if (
        request !== eventsRequest ||
        session !== state.session ||
        state.module !== "events"
      )
        return;
      $("calendar-coverage").textContent = error.message;
      $("calendar-grid").innerHTML = "";
    }
  }
  function renderCalendar() {
    const location = $("event-location").value,
      type = $("event-type").value,
      timing = $("event-timing").value;
    const all = state.eventRows;
    for (const [id, field, label] of [
      ["event-location", "location", "All locations"],
      ["event-type", "category", "All categories"],
    ]) {
      const selected = $(id).value;
      $(id).innerHTML =
        '<option value="all">' +
        label +
        "</option>" +
        [...new Set(all.map((row) => row.data[field] || "Not specified"))]
          .map(
            (value) =>
              '<option value="' +
              escape(value) +
              '">' +
              escape(value) +
              "</option>",
          )
          .join("");
      $(id).value = selected || "all";
    }
    const rows = all.filter(
      (row) =>
        (!location || location === "all" || row.data.location === location) &&
        (!type || type === "all" || row.data.category === type) &&
        (timing === "all" ||
          (timing === "upcoming"
            ? new Date(row.data.dateTime) >= new Date()
            : new Date(row.data.dateTime) < new Date())),
    );
    const stats = eventStats(rows, new Date(), "dateTime");
    $("event-metrics").innerHTML = [
      ["Events", stats.total],
      ["Upcoming", stats.upcoming],
      ["Past", stats.past],
      ["Cancelled", stats.cancelled],
    ]
      .map(
        ([label, value]) =>
          '<div class="card"><span class="muted small">' +
          label +
          '</span><div class="metric-value">' +
          value +
          "</div></div>",
      )
      .join("");
    const upcoming = rows
      .filter((row) =>
        !["cancelled", "canceled", "rejected"].includes(String(row.data.status).toLowerCase()) &&
        new Date(row.data.dateTime) >= new Date(),
      )
      .sort((a, b) => new Date(a.data.dateTime) - new Date(b.data.dateTime))
      .slice(0, 3);
    const featured = upcoming.length
      ? upcoming
      : rows
          .filter((row) => !["cancelled", "canceled", "rejected"].includes(String(row.data.status).toLowerCase()))
          .sort((a, b) => new Date(b.data.dateTime) - new Date(a.data.dateTime))
          .slice(0, 3);
    $("event-spotlight").innerHTML =
      '<div class="section-heading"><div><div class="eyebrow">' + (upcoming.length ? 'Coming up' : 'Recently held') +
      '</div><h2>' + (upcoming.length ? 'Events to watch' : 'Recent events') +
      '</h2></div><span class="section-caption">From the current event sample</span></div><div class="event-spotlight-grid">' +
      (featured.length ? featured.map((row, index) =>
        '<button class="event-spotlight-card event-tone-' + index + '" data-spotlight="' +
        escape(row.id) + '"><span class="event-spotlight-art" aria-hidden="true"><span>✦</span></span><span class="event-spotlight-body"><small>' +
        escape(row.data.category || "Event") + '</small><strong>' +
        escape(row.data.title || "Untitled event") + '</strong><span>' +
        escape(readable("dateTime", row.data.dateTime)) +
        (row.data.location ? ' · ' + escape(row.data.location) : '') +
        '</span></span><span class="event-spotlight-arrow" aria-hidden="true">↗</span></button>',
      ).join('') : '<div class="card event-empty">No events in this selection. Try a wider period.</div>') +
      '</div>';
    $("event-spotlight").querySelectorAll("[data-spotlight]").forEach((button) =>
      (button.onclick = () => {
        state.resource = "events";
        openDetail(featured.find((row) => row.id === button.dataset.spotlight));
      }),
    );
    const breakdown = (pairs) =>
      pairs
        .map(
          ([label, count]) =>
            '<div class="breakdown"><span>' +
            escape(label) +
            '</span><div class="bar"><span style="width:' +
            Math.round((count / Math.max(1, stats.total)) * 100) +
            '%"></span></div><strong>' +
            count +
            "</strong></div>",
        )
        .join("") || '<p class="muted">No matching events.</p>';
    $("event-locations").innerHTML = breakdown(stats.locations);
    $("event-types").innerHTML = breakdown(stats.types);
    const [year, month] = $("calendar-month").value.split("-").map(Number),
      first = new Date(Date.UTC(year, month - 1, 1)),
      start = new Date(first);
    start.setUTCDate(1 - ((first.getUTCDay() + 6) % 7));
    let content = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      .map((day) => '<div class="weekday">' + day + "</div>")
      .join("");
    for (let i = 0; i < 42; i++) {
      const date = new Date(+start + i * 86400000),
        key = date.toISOString().slice(0, 10);
      content +=
        '<div class="day ' +
        (date.getUTCMonth() !== month - 1 ? "outside" : "") +
        " " +
        (state.eventDay === key ? "selected" : "") +
        '"><button class="day-number" data-day="' +
        key +
        '" aria-label="Events on ' +
        key +
        '">' +
        date.getUTCDate() +
        "</button>" +
        rows
          .filter((row) => String(row.data.dateTime).slice(0, 10) === key)
          .map(
            (row) =>
              '<button class="calendar-event" data-event="' +
              escape(row.id) +
              '">' +
              escape(row.data.title || row.id) +
              "</button>",
          )
          .join("") +
        "</div>";
    }
    $("calendar-grid").innerHTML = content;
    $("calendar-grid")
      .querySelectorAll("[data-day]")
      .forEach(
        (button) =>
          (button.onclick = () => {
            state.eventDay = button.dataset.day;
            renderCalendar();
            state.resource = "events";
            renderTable(
              rows.filter(
                (row) => row.data.dateTime.slice(0, 10) === state.eventDay,
              ),
            );
            $("page-label").textContent =
              "Calendar day " + state.eventDay + " · bounded metadata results";
            $("previous").disabled = true;
            $("next").disabled = true;
          }),
      );
    $("calendar-grid")
      .querySelectorAll("[data-event]")
      .forEach(
        (button) =>
          (button.onclick = () => {
            state.resource = "events";
            openDetail(rows.find((row) => row.id === button.dataset.event));
          }),
      );
  }
  async function loadHealth() {
    try {
      const result = await api("health");
      if (state.module !== "operations") return;
      $("health").hidden = false;
      $("health").innerHTML =
        '<div class="card"><h2>Backend & service health</h2><ul>' +
        Object.entries(result)
          .map(
            ([key, value]) =>
              "<li>" +
              escape(titleCase(key)) +
              ": " +
              escape(
                typeof value === "object" ? JSON.stringify(value) : value,
              ) +
              "</li>",
          )
          .join("") +
        "</ul></div>";
    } catch (error) {
      notice(error.message, "error");
    }
  }
  function calendarMonth(offset) {
    const [year, month] = $("calendar-month").value.split("-").map(Number),
      start = new Date(Date.UTC(year, month - 1 + offset, 1)),
      end = new Date(Date.UTC(year, month + offset, 0));
    $("calendar-month").value = start.toISOString().slice(0, 7);
    $("period").value = "custom";
    $("from").value = start.toISOString().slice(0, 10);
    $("to").value = end.toISOString().slice(0, 10);
    $("custom-dates").hidden = false;
    state.previous = [];
    state.eventDay = null;
    loadRecords();
    loadEvents();
    loadResourceInsights();
  }
  $("calendar-month").value = currentMonth();
  $("calendar-prev").onclick = () => calendarMonth(-1);
  $("calendar-next").onclick = () => calendarMonth(1);
  $("calendar-month").onchange = () => calendarMonth(0);
  for (const id of ["event-location", "event-type", "event-timing"])
    $(id).onchange = renderCalendar;
  $("calendar-clear").onclick = () => {
    state.eventDay = null;
    renderCalendar();
    loadRecords();
  };
  $("period").onchange = () => {
    $("custom-dates").hidden = $("period").value !== "custom";
    syncRecordSort();
    if ($("period").value !== "custom") $("apply-period").click();
  };
  $("apply-period").onclick = async () => {
    try {
      const params = rangeParams();
      state.previous = [];
      state.eventDay = null;
      if (params.get("from"))
        $("calendar-month").value = params.get("from").slice(0, 7);
      if (state.module === "overview") await loadOverview();
      else if (state.module === 'website') await loadWebsiteInsights();
      else if (state.module === "treasury") await loadTreasury();
      else {
        await Promise.all([
          loadRecords(),
          loadResourceInsights(),
          state.module === "events" ? loadEvents() : Promise.resolve(),
        ]);
      }
    } catch (error) {
      notice(error.message, "error");
    }
  };
  $("refresh").onclick = async () => {
    state.forceFresh = true;
    try {
      await $("apply-period").onclick();
    } finally {
      state.forceFresh = false;
    }
  };
  $("record-filter").onsubmit = (event) => {
    event.preventDefault();
    state.parent = $("parent-id").value.trim() || null;
    state.nested = $("nested-id").value.trim() || null;
    state.previous = [];
    loadRecords();
    loadResourceInsights();
  };
  $("next").onclick = () => {
    state.previous.push(state.currentCursor || null);
    state.currentCursor = state.cursor;
    loadRecords(state.cursor);
  };
  $("previous").onclick = () => {
    state.currentCursor = state.previous.pop();
    loadRecords(state.currentCursor);
  };
  $("related-back").onclick = () => {
    if (state.relatedOrigin === "users" && state.relatedUserId) {
      const id = state.relatedUserId;
      state.module = "users";
      state.resource = "users";
      state.parent = null;
      state.nested = null;
      state.previous = [];
      renderTabs();
      $("related-back").hidden = true;
      openDetail({ id });
      return;
    }
    state.resource = state.relatedOrigin;
    state.parent = RESOURCES[state.resource].parent ? state.parent : null;
    state.nested = null;
    state.previous = [];
    $("related-back").hidden = true;
    renderTabs();
    loadRecords();
    loadResourceInsights();
  };
  $("close-detail").onclick = () => {
    $("dialog").hidden = true;
    if ($("dialog").classList.contains("detail-page-content")) {
      openModule("users");
      return;
    }
    state.returnFocus?.focus();
  };
  $("cancel-action").onclick = () => {
    $("action-form").hidden = true;
  };
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if ($("dialog").classList.contains("dialog")) {
        $("dialog").hidden = true;
        state.returnFocus?.focus();
      }
      document.body.classList.remove("nav-open");
      $("mobile-nav").setAttribute("aria-expanded", "false");
    }
    if (
      event.key === "Tab" &&
      !$("dialog").hidden &&
      $("dialog").classList.contains("dialog")
    ) {
      const nodes = [
        ...$("dialog").querySelectorAll(
          "button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])",
        ),
      ].filter((node) => !node.closest("[hidden]"));
      const first = nodes[0],
        last = nodes.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  });
  $("mobile-nav").onclick = () => {
    document.body.classList.toggle("nav-open");
    $("mobile-nav").setAttribute(
      "aria-expanded",
      String(document.body.classList.contains("nav-open")),
    );
  };
  async function enter() {
    const user = state.user;
    const session = await api("session");
    if (!preview && state.user !== user) return;
    state.session = session;
    $("login").hidden = true;
    $("app").hidden = false;
    const roleNames = {
      super_admin: "Owner",
      finance: "Finance",
      operations: "Events & operations",
      support: "Support",
      analyst: "Analyst",
    };
    $("role").textContent =
      (preview ? "Preview · " : "") +
      state.session.roles.map((role) => roleNames[role] || titleCase(role)).join(", ");
    $("identity").textContent = preview
      ? "Local design preview"
      : state.user?.displayName || state.user?.email || "Team member";
    $("version").textContent = VERSION;
    $("signout").hidden = preview;
    $("live-signin").hidden = !preview;
    document.querySelector(".live-indicator").hidden = preview;
    if (!preview && state.session.resources.includes("ultraAccessRequests")) await refreshUltraPending();
    if (state.ultraTimer) clearInterval(state.ultraTimer);
    if (!preview && state.session.resources.includes("ultraAccessRequests"))
      state.ultraTimer = setInterval(() => { if (!document.hidden) void refreshUltraPending(); }, 30000);
    await openModule(!preview && new URLSearchParams(location.search).has('funding') ? 'treasury' : !preview && state.pendingUltra > 0 && state.session.resources.includes("ultraAccessRequests") ? 'subscriptions' : 'overview');
  }
  if (preview) {
    await enter();
  } else {
    const [
      { initializeApp },
      {
        getAuth,
        onAuthStateChanged,
        signInWithEmailAndPassword,
        sendPasswordResetEmail,
        signOut,
      },
    ] = await (authLoader
      ? authLoader()
      : Promise.all([
          import("https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js"),
          import("https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js"),
        ]));
    const firebase = initializeApp({
      apiKey: "AIzaSyCMTs10x-2tnzivvx5PW7d9r3KdfncUKpo",
      authDomain: "dmap-50136.firebaseapp.com",
      projectId: "dmap-50136",
      storageBucket: "dmap-50136.firebasestorage.app",
      messagingSenderId: "695873306591",
      appId: "1:695873306591:web:c51485253a7c7d9849ce6a",
    });
    state.auth = getAuth(firebase);
    let connecting = null;
    let explicitLogin = false;
    let retryDashboard = false;
    const signInLabel = () => (retryDashboard ? "Retry dashboard" : "Sign in");
    const authMessage = (error) => {
      if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-email"].includes(error?.code))
        return "Firebase could not verify that email and password. Use the email linked to your Hubpas account, or reset its password below.";
      if (error?.code === "auth/too-many-requests")
        return "Firebase has temporarily limited sign-in attempts. Wait a little before trying again or reset your password.";
      return error?.message || "Firebase sign-in could not complete.";
    };
    const showLoginFailure = (error, signedIn = !!state.user) => {
      retryDashboard = signedIn && !!state.user && error.status !== 401;
      $("app").hidden = true;
      $("login").hidden = false;
      $("login-error").textContent = signedIn
        ? "Signed in successfully, but dashboard access could not open. " +
          error.message
        : authMessage(error);
      $("login-error").hidden = false;
      $("login-status").textContent = signedIn
        ? "Firebase sign-in succeeded. Dashboard connection failed."
        : "Sign-in did not complete.";
      $("login-signout").hidden = !state.user;
      $("login-continue").hidden = !state.user;
    };
    const connectUser = (user) => {
      if (connecting) return connecting;
      state.user = user;
      $("login-status").textContent =
        "Signed in. Checking dashboard access and connecting to Firestore…";
      $("login-submit").disabled = true;
      $("login-submit").textContent = "Opening dashboard…";
      connecting = enter()
        .then(() => {
          retryDashboard = false;
        })
        .catch((error) => {
          showLoginFailure(error);
          throw error;
        })
        .finally(() => {
          connecting = null;
          $("login-submit").disabled = false;
          $("login-submit").textContent = signInLabel();
        });
      return connecting;
    };
    for (const id of ["email", "password"]) {
      $(id).addEventListener("input", () => {
        retryDashboard = false;
        if (!connecting) $("login-submit").textContent = signInLabel();
      });
    }
    $("login-submit").disabled = false;
    $("login-submit").textContent = "Sign in";
    $("login-continue").onclick = async () => {
      if (!state.user) return;
      explicitLogin = true;
      $("login-error").hidden = true;
      $("login-continue").disabled = true;
      try {
        await connectUser(state.user);
      } catch {
        // connectUser presents the server's access error on the sign-in screen.
      } finally {
        $("login-continue").disabled = false;
      }
    };
    $("reset-password").disabled = false;
    $("reset-password").onclick = async () => {
      const email = $("email");
      if (!email.value.trim() || !email.checkValidity()) {
        email.reportValidity();
        email.focus();
        return;
      }
      $("reset-password").disabled = true;
      $("login-error").hidden = true;
      $("login-status").textContent = "Requesting a Firebase password reset email…";
      try {
        await sendPasswordResetEmail(state.auth, email.value.trim());
        $("login-status").textContent = "If this email belongs to a Hubpas account, Firebase has sent password reset instructions. Check your inbox and spam folder.";
      } catch (error) {
        $("login-error").textContent = error?.code === "auth/invalid-email"
          ? "Enter a valid account email to request a reset."
          : "Password reset could not be requested. " + authMessage(error);
        $("login-error").hidden = false;
        $("login-status").textContent = "Password reset did not complete.";
      } finally {
        $("reset-password").disabled = false;
      }
    };
    $("login-status").textContent = "Ready to sign in to Hubpas.";
    $("login-form").onsubmit = async (event) => {
      event.preventDefault();
      explicitLogin = true;
      $("login-error").textContent = "";
      $("login-error").hidden = true;
      $("login-submit").disabled = true;
      $("login-submit").textContent = "Signing in…";
      $("login-status").textContent = "Checking your account with Firebase…";
      let signedIn = false;
      try {
        if (retryDashboard && state.user) {
          signedIn = true;
          await connectUser(state.user);
          return;
        }
        const credential = await signInWithEmailAndPassword(
          state.auth,
          $("email").value.trim(),
          $("password").value,
        );
        signedIn = true;
        await connectUser(credential.user);
      } catch (error) {
        explicitLogin = false;
        showLoginFailure(error, signedIn);
      } finally {
        $("login-submit").disabled = false;
        $("login-submit").textContent = signInLabel();
      }
    };
    $("signout").onclick = () => signOut(state.auth);
    onAuthStateChanged(state.auth, async (user) => {
      state.user = user;
      if (!user) {
        retryDashboard = false;
        $("login-continue").hidden = true;
        $("login-signout").hidden = true;
        pendingReads.forEach((promise) => promise.cancel?.());
        pendingReads.clear();
        explicitLogin = false;
        state.request++;
        state.session = null;
        state.treasury = null;
        state.rows = [];
        state.detail = null;
        state.access = null;
        $("access-form").hidden = true;
        state.eventRows = [];
        $("overview").innerHTML = "";
        $("detail-fields").innerHTML = "";
        $("treasury").innerHTML = "";
        $("table").innerHTML = "";
        $("dialog").hidden = true;
        $("app").hidden = true;
        $("login").hidden = false;
        return;
      }
      if (!explicitLogin) {
        $("app").hidden = true;
        $("login").hidden = false;
        $("login-error").hidden = true;
        $("login-continue").hidden = false;
        $("login-signout").hidden = false;
        $("login-status").textContent =
          "A Hubpas account is saved in this browser. Continue with it, or enter a different account below.";
        return;
      }
      try {
        await connectUser(user);
      } catch (error) {
        // connectUser displays the failure for restored and newly signed-in accounts.
      }
    });
    $("login-signout").onclick = () => signOut(state.auth);
  }
  return { state, api, openModule, loadRecords, loadTreasury, loadEvents };
}
if (typeof document !== "undefined" && !globalThis.__HUBPAS_TEST__)
  mountDashboard().catch((error) => {
    const node = document.getElementById("login-error");
    if (node) {
      node.textContent = error.message;
      node.hidden = false;
      document.getElementById("login-status").textContent =
        "Firebase sign-in could not initialize. Reload the page and check your connection.";
    }
  });
