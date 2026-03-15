import "./styles.css";

type AuthUser = {
  id: string;
  name: string;
  email: string;
};

type AuthResponse = {
  token: string;
  user: AuthUser;
};

type FilterProfile = {
  id: string;
  name: string;
  keywordsInclude: string[];
  keywordsExclude: string[];
  regions: string[];
  modalities: string[];
  maxPostsPerRun: number;
  onlyRecentDays: number;
  isActive: boolean;
};

type Destination = {
  id: string;
  name: string;
  type: "WHATSAPP_DIRECT" | "WHATSAPP_GROUP";
  phoneNumber?: string | null;
  groupIdentifier?: string | null;
  inviteLink?: string | null;
  isActive: boolean;
};

const apiBaseUrl = "http://localhost:3333";
const tokenKey = "job_dispatcher_token";
const userKey = "job_dispatcher_user";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("App container not found");
}

const state = {
  token: localStorage.getItem(tokenKey) ?? "",
  user: parseStoredUser(),
  filters: [] as FilterProfile[],
  destinations: [] as Destination[],
  authMode: "login" as "login" | "register",
  loading: false,
  message: "",
  error: ""
};

function parseStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(userKey);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

function setSession(auth: AuthResponse) {
  state.token = auth.token;
  state.user = auth.user;
  localStorage.setItem(tokenKey, auth.token);
  localStorage.setItem(userKey, JSON.stringify(auth.user));
}

function clearSession() {
  state.token = "";
  state.user = null;
  state.filters = [];
  state.destinations = [];
  localStorage.removeItem(tokenKey);
  localStorage.removeItem(userKey);
}

function setFeedback(message = "", error = "") {
  state.message = message;
  state.error = error;
  render();
}

function splitTags(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

async function apiFetch<T>(path: string, options: RequestInit = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
      ...(options.headers ?? {})
    }
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.error ?? `Erro ${response.status}`);
  }

  return data as T;
}

async function loadDashboardData() {
  if (!state.token) {
    return;
  }

  state.loading = true;
  render();

  try {
    const [filters, destinations] = await Promise.all([
      apiFetch<FilterProfile[]>("/filters"),
      apiFetch<Destination[]>("/destinations")
    ]);

    state.filters = filters;
    state.destinations = destinations;
    state.error = "";
  } catch (error) {
    state.error = error instanceof Error ? error.message : "Falha ao carregar painel";
  } finally {
    state.loading = false;
    render();
  }
}

async function handleRegister(event: SubmitEvent) {
  event.preventDefault();

  const form = event.currentTarget as HTMLFormElement;
  const formData = new FormData(form);

  try {
    await apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: formData.get("name"),
        email: formData.get("email"),
        password: formData.get("password")
      })
    });

    setFeedback("Cadastro realizado. Agora faca login.");
    form.reset();
  } catch (error) {
    setFeedback("", error instanceof Error ? error.message : "Falha no cadastro");
  }
}

async function handleLogin(event: SubmitEvent) {
  event.preventDefault();

  const form = event.currentTarget as HTMLFormElement;
  const formData = new FormData(form);

  try {
    const auth = await apiFetch<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: formData.get("email"),
        password: formData.get("password")
      })
    });

    setSession(auth);
    setFeedback(`Boas-vindas, ${auth.user.name}.`);
    await loadDashboardData();
  } catch (error) {
    setFeedback("", error instanceof Error ? error.message : "Falha no login");
  }
}

async function handleCreateFilter(event: SubmitEvent) {
  event.preventDefault();

  const form = event.currentTarget as HTMLFormElement;
  const formData = new FormData(form);

  try {
    await apiFetch<FilterProfile>("/filters", {
      method: "POST",
      body: JSON.stringify({
        name: formData.get("name"),
        keywordsInclude: splitTags(String(formData.get("keywordsInclude") ?? "")),
        keywordsExclude: splitTags(String(formData.get("keywordsExclude") ?? "")),
        regions: splitTags(String(formData.get("regions") ?? "")),
        modalities: splitTags(String(formData.get("modalities") ?? "")),
        maxPostsPerRun: Number(formData.get("maxPostsPerRun") ?? 10),
        onlyRecentDays: Number(formData.get("onlyRecentDays") ?? 7),
        isActive: true
      })
    });

    form.reset();
    setFeedback("Filtro cadastrado com sucesso.");
    await loadDashboardData();
  } catch (error) {
    setFeedback("", error instanceof Error ? error.message : "Falha ao salvar filtro");
  }
}

async function handleCreateDestination(event: SubmitEvent) {
  event.preventDefault();

  const form = event.currentTarget as HTMLFormElement;
  const formData = new FormData(form);

  try {
    await apiFetch<Destination>("/destinations", {
      method: "POST",
      body: JSON.stringify({
        name: formData.get("name"),
        type: formData.get("type"),
        phoneNumber: formData.get("phoneNumber"),
        groupIdentifier: formData.get("groupIdentifier"),
        inviteLink: formData.get("inviteLink"),
        isActive: true
      })
    });

    form.reset();
    setFeedback("Destino salvo com sucesso.");
    await loadDashboardData();
  } catch (error) {
    setFeedback("", error instanceof Error ? error.message : "Falha ao salvar destino");
  }
}

function bindEvents() {
  document.querySelector<HTMLFormElement>("[data-register-form]")?.addEventListener("submit", handleRegister);
  document.querySelector<HTMLFormElement>("[data-login-form]")?.addEventListener("submit", handleLogin);
  document.querySelector<HTMLFormElement>("[data-filter-form]")?.addEventListener("submit", handleCreateFilter);
  document.querySelector<HTMLFormElement>("[data-destination-form]")?.addEventListener("submit", handleCreateDestination);
  document.querySelector<HTMLButtonElement>("[data-logout]")?.addEventListener("click", () => {
    clearSession();
    setFeedback("Sessao encerrada.");
  });
  document.querySelector<HTMLButtonElement>("[data-refresh]")?.addEventListener("click", () => {
    loadDashboardData();
  });
  document.querySelectorAll<HTMLElement>("[data-auth-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      state.authMode = button.dataset.authMode === "register" ? "register" : "login";
      state.message = "";
      state.error = "";
      render();
    });
  });
}

function renderAuthForm() {
  if (state.authMode === "register") {
    return `
      <form class="glass-panel auth-panel" data-register-form>
        <div class="panel-header">
          <span class="eyebrow">Nova conta</span>
          <h2>Crie seu espaco de curadoria</h2>
          <p>Comece cadastrando sua conta para organizar filtros e destinos com rapidez.</p>
        </div>
        <label>
          Nome
          <input name="name" placeholder="Seu nome" required />
        </label>
        <label>
          E-mail
          <input name="email" type="email" placeholder="voce@email.com" required />
        </label>
        <label>
          Senha
          <input name="password" type="password" placeholder="Minimo 6 caracteres" required />
        </label>
        <button type="submit">Criar conta</button>
      </form>
    `;
  }

  return `
    <form class="glass-panel auth-panel" data-login-form>
      <div class="panel-header">
        <span class="eyebrow">Acesso</span>
        <h2>Entre para continuar</h2>
        <p>Retome seu painel e acompanhe os filtros e destinos ja configurados.</p>
      </div>
      <label>
        E-mail
        <input name="email" type="email" placeholder="voce@email.com" required />
      </label>
      <label>
        Senha
        <input name="password" type="password" placeholder="Sua senha" required />
      </label>
      <button type="submit">Acessar painel</button>
    </form>
  `;
}

function renderAuthView() {
  return `
    <main class="shell">
      <section class="hero-card">
        <div class="hero-copy">
          <span class="eyebrow">Job Dispatcher</span>
          <h1>Receba vagas filtradas com um painel simples, bonito e direto ao ponto.</h1>
          <p>
            Cadastre seus criterios, defina o destino e transforme a coleta de oportunidades
            em uma rotina organizada para voce ou para sua comunidade.
          </p>
          <div class="hero-pills">
            <span>Vagas recentes</span>
            <span>Filtros por perfil</span>
            <span>Entrega automatizada</span>
          </div>
        </div>

        <div class="auth-stack">
          <div class="auth-switcher glass-panel">
            <button class="${state.authMode === "login" ? "switch-active" : "switch-idle"}" type="button" data-auth-mode="login">Login</button>
            <button class="${state.authMode === "register" ? "switch-active" : "switch-idle"}" type="button" data-auth-mode="register">Cadastro</button>
          </div>
          ${renderAuthForm()}
        </div>
      </section>
      ${renderFeedback()}
    </main>
  `;
}

function renderDashboardView() {
  return `
    <main class="shell">
      <section class="topbar glass-strip">
        <div>
          <span class="eyebrow">Painel ativo</span>
          <h1>Ola, ${state.user?.name ?? "usuario"}</h1>
          <p>Gerencie filtros, destinos e a base do seu MVP em um unico lugar.</p>
        </div>
        <div class="topbar-actions">
          <button class="secondary" data-refresh>${state.loading ? "Atualizando..." : "Atualizar"}</button>
          <button class="ghost" data-logout>Sair</button>
        </div>
      </section>

      ${renderFeedback()}

      <section class="stats-grid">
        <article class="stat-card">
          <strong>${state.filters.length}</strong>
          <span>Filtros ativos</span>
        </article>
        <article class="stat-card">
          <strong>${state.destinations.length}</strong>
          <span>Destinos cadastrados</span>
        </article>
        <article class="stat-card accent">
          <strong>7 dias</strong>
          <span>Janela padrao de vagas recentes</span>
        </article>
      </section>

      <section class="dashboard-grid">
        <form class="glass-panel" data-filter-form>
          <h2>Novo filtro</h2>
          <label>Nome<input name="name" placeholder="Node remoto Brasil" required /></label>
          <label>Palavras-chave<input name="keywordsInclude" placeholder="node, typescript, backend" /></label>
          <label>Excluir<input name="keywordsExclude" placeholder="estagio, senior manager" /></label>
          <label>Regioes<input name="regions" placeholder="brasil, sao paulo" /></label>
          <label>Modalidades<input name="modalities" placeholder="remote, hybrid" /></label>
          <div class="inline-fields">
            <label>Maximo de posts<input name="maxPostsPerRun" type="number" value="10" min="1" max="50" /></label>
            <label>Dias recentes<input name="onlyRecentDays" type="number" value="7" min="1" max="30" /></label>
          </div>
          <button type="submit">Salvar filtro</button>
        </form>

        <form class="glass-panel" data-destination-form>
          <h2>Novo destino</h2>
          <label>Nome<input name="name" placeholder="Grupo principal" required /></label>
          <label>
            Tipo
            <select name="type">
              <option value="WHATSAPP_DIRECT">WhatsApp direto</option>
              <option value="WHATSAPP_GROUP">WhatsApp grupo</option>
            </select>
          </label>
          <label>Telefone<input name="phoneNumber" placeholder="5511999999999" /></label>
          <label>Identificador do grupo<input name="groupIdentifier" placeholder="grupo-time-vagas" /></label>
          <label>Link de convite<input name="inviteLink" placeholder="https://chat.whatsapp.com/..." /></label>
          <button type="submit">Salvar destino</button>
        </form>

        <section class="glass-panel list-panel">
          <h2>Filtros cadastrados</h2>
          <div class="chip-list">
            ${state.filters.length === 0 ? "<p>Nenhum filtro criado ainda.</p>" : state.filters
              .map(
                (filter) => `
                <article class="list-card">
                  <strong>${filter.name}</strong>
                  <span>${filter.keywordsInclude.join(", ") || "Sem palavras-chave"}</span>
                  <small>${filter.regions.join(", ") || "Sem regiao"} - ${filter.modalities.join(", ") || "Sem modalidade"}</small>
                </article>
              `
              )
              .join("")}
          </div>
        </section>

        <section class="glass-panel list-panel">
          <h2>Destinos cadastrados</h2>
          <div class="chip-list">
            ${state.destinations.length === 0 ? "<p>Nenhum destino criado ainda.</p>" : state.destinations
              .map(
                (destination) => `
                <article class="list-card">
                  <strong>${destination.name}</strong>
                  <span>${destination.type === "WHATSAPP_DIRECT" ? "WhatsApp direto" : "WhatsApp grupo"}</span>
                  <small>${destination.phoneNumber ?? destination.groupIdentifier ?? destination.inviteLink ?? "Sem identificador"}</small>
                </article>
              `
              )
              .join("")}
          </div>
        </section>
      </section>
    </main>
  `;
}

function renderFeedback() {
  if (!state.message && !state.error) {
    return "";
  }

  return `
    <section class="feedback ${state.error ? "error" : "success"}">
      ${state.error || state.message}
    </section>
  `;
}

function render() {
  app.innerHTML = state.user ? renderDashboardView() : renderAuthView();
  bindEvents();
}

render();

if (state.token) {
  loadDashboardData();
}
