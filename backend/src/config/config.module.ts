import { Module } from "@nestjs/common";
import { ConfigModule as NestConfigModule } from "@nestjs/config";
import * as path from "path";

@Module({
  imports: [
    NestConfigModule.forRoot({
      // Load .env from project root (one level up from backend/)
      envFilePath: [
        path.resolve(__dirname, "../../..", ".env"),
        path.resolve(__dirname, "../../..", ".env.local"),
      ],
      isGlobal: true, // Make config available globally
      expandVariables: true, // Support variable expansion in .env
    }),
  ],
  exports: [NestConfigModule],
})
export class ConfigModule {}
