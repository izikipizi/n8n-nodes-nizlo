# n8n-nodes-nizlo

An open-source, read-only [n8n](https://n8n.io/) community node for the [Nizlo](https://nizlo.com/) RMM API.

The first release supports tenant-scoped reads for:

- customers (get one or many)
- sites (get one or many)
- endpoints (get one or many)
- alerts (get many)

List operations support server-side filters and pagination. The node does not create, update, delete, execute, patch, reboot, or remotely access anything.

Use the [Nizlo n8n integration guide](https://izikipizi.github.io/nizlo-msp-operations-resources/n8n-rmm-integration.html?utm_source=github&utm_medium=repository&utm_campaign=n8n_integration&utm_content=readme) to review the permissions and run one inactive example in a test instance.

## Try the built-in HTTP Request workflows

You can read the first 50 active critical alerts from an authorized Nizlo workspace using n8n's built-in HTTP Request node. The example starts inactive and uses a Header Auth credential with a Nizlo token limited to `alerts.view`. It requires no community-node installation.

[Download the workflow and follow the setup steps](https://izikipizi.github.io/nizlo-msp-operations-resources/n8n-rmm-integration.html?utm_source=github&utm_medium=repository&utm_campaign=n8n_integration&utm_content=built_in_http#built-in-http-template).

For endpoint triage, the [offline Windows workflow](https://izikipizi.github.io/nizlo-msp-operations-resources/n8n-rmm-integration.html?utm_source=github&utm_medium=repository&utm_campaign=n8n_integration&utm_content=built_in_http_offline_windows#built-in-offline-windows-template) uses the same built-in node to read one page of up to 100 active Windows endpoints reported offline. It starts inactive and contains no saved credential. Use a token with the `devices.view` scope and the corresponding technician permission in an authorized test workspace.

For an inventory or service desk handoff, use the [customer-site reconciliation workflow](https://izikipizi.github.io/nizlo-msp-operations-resources/n8n-rmm-integration.html?utm_source=github&utm_medium=repository&utm_campaign=n8n_customer_site_reconciliation&utm_content=community_node_readme#customer-site-reconciliation). It reads the first active-site page for one customer, validates customer scope and site identity, and tells you whether more pages are needed. Import it inactive and select a local Header Auth credential with `devices.view`. This workflow uses built-in nodes and passed import and execution tests in n8n 2.50.7 with a simulated API.

If a workflow returns `200 OK` with no rows when you expected a match, [verify the token's workspace and permissions](https://izikipizi.github.io/nizlo-msp-operations-resources/n8n-rmm-integration.html?utm_source=github&utm_medium=repository&utm_campaign=n8n_integration&utm_content=readme_workspace_check#verify-workspace-before-empty-result) before changing the filters. Run that check separately using the same local Header Auth credential.

## Requirements

- self-hosted n8n with community nodes enabled
- an active Nizlo technician account
- a Nizlo personal access token containing only the permissions required by the workflow
  - `devices.view` for customers, sites, and endpoints
  - `alerts.view` for alerts

Nizlo personal tokens remain attached to an active technician identity. Their effective permissions are the intersection of the token scope and that technician's current role.

## Installation

A self-hosted n8n administrator can build and install the source from [GitHub tag v0.1.0](https://github.com/izikipizi/n8n-nodes-nizlo/releases/tag/v0.1.0). The tag resolves to [commit d9ce64e](https://github.com/izikipizi/n8n-nodes-nizlo/tree/d9ce64e8b25abcb280e5cc5ffc3834a121cf850d). npm registry publishing and n8n Cloud verification remain pending.

```bash
cd ~/.n8n/nodes
npm install github:izikipizi/n8n-nodes-nizlo#v0.1.0
```

From the same directory, run `npm ls n8n-nodes-nizlo --depth=0` and check that it reports `n8n-nodes-nizlo@0.1.0`. Restart n8n after the expected version appears. Review n8n's current [community-node installation guidance](https://docs.n8n.io/integrations/community-nodes/installation-and-management/manual-installation) before adding any third-party package to a production instance.

Running in queue mode? Use the [queue worker installation check](https://izikipizi.github.io/nizlo-msp-operations-resources/n8n-rmm-integration.html?utm_source=github&utm_medium=repository&utm_campaign=n8n_integration&utm_content=readme_queue_worker#queue-worker-install-check) to verify the pinned package and a read-only execution on a worker before scheduling it.

## Credentials

1. In Nizlo, open **Admin → API Access**.
2. Create a personal access token with the narrowest permissions needed by the workflow.
3. Copy the token when it is shown; Nizlo returns the full token only once.
4. In n8n, create a **Nizlo API** credential and paste the token.
5. Run the credential test. It calls only `GET https://app.nizlo.com/api/v1/auth/me`.

The node uses the fixed production API origin and does not accept a custom host, which avoids sending the token to an arbitrary destination.

If the credential test succeeds but an operation returns `403`, compare the operation's required permission with the token's effective permissions. The credential test confirms the token can identify its technician. A device or alert read also requires the appropriate permission in both the token and the technician's current role. For endpoint workflows, use the [first-read checklist](https://izikipizi.github.io/nizlo-msp-operations-resources/rmm-api-integration-preflight-checklist.html?utm_source=github&utm_medium=repository&utm_campaign=n8n_integration&utm_content=credential_first_read#powershell-first-read) to verify one authorized read before scheduling the workflow.

## Operations

| Resource | Operations | Common filters |
| --- | --- | --- |
| Customer | Get, Get Many | search, lifecycle |
| Site | Get, Get Many | search, customer ID, lifecycle |
| Endpoint | Get, Get Many | customer/site/tag, status, platform, kind, attention, favorites, lifecycle |
| Alert | Get Many | search, IDs, status, severity, assignment, source |

`Return All` follows Nizlo's stable page envelope until the reported total is reached. A bounded `Limit` is available when only part of the result set is needed.

Use the [stale-device report preflight](https://izikipizi.github.io/nizlo-msp-operations-resources/rmm-api-integration-preflight-checklist.html?utm_source=github&utm_medium=repository&utm_campaign=n8n_integration&utm_content=stale_device_preflight#stale-device-inventory) to test cutoff dates, pagination and customer grouping before using endpoint reads in a scheduled report.

## Example workflows

The repository includes two inactive, importable examples. Import the JSON into n8n, select your own **Nizlo API** credential on the Nizlo node, review the filters, and run it manually:

- [`active-critical-alerts.json`](examples/active-critical-alerts.json) reads up to 50 unresolved critical alerts.
- [`offline-windows-endpoints.json`](examples/offline-windows-endpoints.json) reads up to 100 active Windows endpoints currently reported offline.

Neither example sends messages or mutates Nizlo data. They intentionally omit credentials so secrets never travel with the workflow file.

## Development

```bash
npm ci
npm test
npm run lint
```

The test command performs a clean n8n node build and checks resource routing, query compaction, and response-envelope handling.

CI also loads the package built from this repository on self-hosted n8n 3.4.1 and checks that the node, its credential type, and the two inactive examples are present. This compatibility check uses no account or API token. See the [release list](https://github.com/izikipizi/n8n-nodes-nizlo/releases) for the separately published versions.

## Publishing

The repository has an npm publishing workflow in [GitHub Actions](.github/workflows/publish.yml) with npm provenance. The workflow requires the tag without its leading `v` to match `package.json`, reruns the build, tests, and official community-node lint rules, and uses npm Trusted Publishing rather than a long-lived repository secret.

## Security and limitations

- This package never asks for a browser session cookie, password, device credential, or agent enrollment token.
- Keep personal tokens out of workflow fields, logs, source control, and screenshots; store them only in n8n credentials.
- Independent service accounts are not currently available in Nizlo.
- The [public OpenAPI 3.1 contract](https://nizlo.com/openapi.json) documents the supported read-only endpoints. Protected routes require a token with the appropriate permissions. See the [RMM API overview](https://nizlo.com/rmm-api?utm_source=github&utm_medium=repository&utm_campaign=n8n_integration&utm_content=api_contract) for token scope and setup.
- The node intentionally starts with read-only operations. Additional operations should not be added without narrow permissions, tests, and clear operator intent.

## Maintainer disclosure

This node is maintained by Nizlo. Kip Ecklund founded Nizlo. Initial implementation and documentation were AI-assisted and human-reviewed. The package is offered as a functional integration, not as an independent endorsement of Nizlo or n8n.

## License

[MIT](LICENSE)
