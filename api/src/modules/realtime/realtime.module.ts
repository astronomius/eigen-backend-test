import { Module, forwardRef } from '@nestjs/common';
import { WebSocketGatewayImpl } from '../../infra/realtime/websocket.gateway';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [forwardRef(() => AuthModule)],
  providers: [
    WebSocketGatewayImpl,
    {
      provide: 'IEventPublisher',
      useExisting: WebSocketGatewayImpl,
    },
  ],
  exports: ['IEventPublisher', WebSocketGatewayImpl],
})
export class RealtimeModule {}
