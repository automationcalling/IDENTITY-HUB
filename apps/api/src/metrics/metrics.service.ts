import { Injectable } from '@nestjs/common';
import { Counter, Histogram, Registry } from 'prom-client';

@Injectable()
export class MetricsService {
  readonly registry = new Registry();

  readonly loginRequestsTotal = new Counter({
    name: 'login_requests_total',
    help: 'OIDC login completions observed at the API (e.g. forwarded from UI metrics later)',
    registers: [this.registry],
    labelNames: ['result'],
  });

  readonly apiLatency = new Histogram({
    name: 'api_latency_seconds',
    help: 'HTTP request duration in seconds',
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2],
    registers: [this.registry],
    labelNames: ['method', 'route', 'status'],
  });

  constructor() {
    this.registry.setDefaultLabels({ service: 'authcore-user-api' });
  }
}
