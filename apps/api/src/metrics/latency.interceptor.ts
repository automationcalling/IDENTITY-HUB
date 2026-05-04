import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { MetricsService } from './metrics.service';

@Injectable()
export class LatencyInterceptor implements NestInterceptor {
  constructor(private readonly metrics: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<{
      method: string;
      route?: { path?: string };
      url?: string;
    }>();
    const start = Date.now();

    return next.handle().pipe(
      tap({
        finalize: () => {
          const res = http.getResponse<{ statusCode?: number }>();
          const elapsed = (Date.now() - start) / 1000;
          const route = req.route?.path ?? req.url?.split('?')[0] ?? 'unknown';
          this.metrics.apiLatency.observe(
            {
              method: req.method,
              route: String(route),
              status: String(res.statusCode ?? 500),
            },
            elapsed,
          );
        },
      }),
    );
  }
}
