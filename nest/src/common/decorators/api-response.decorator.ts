// ✅ Jarabesoft Standard: Swagger API Response Decorators
import { applyDecorators, Type } from '@nestjs/common';
import { ApiResponse, ApiExtraModels, getSchemaPath } from '@nestjs/swagger';

export const ApiStandardResponse = <TModel extends Type<any>>(
  model: TModel,
  status: number = 200,
  description: string = 'Success',
) => {
  return applyDecorators(
    ApiExtraModels(model),
    ApiResponse({
      status,
      description,
      schema: {
        allOf: [
          {
            properties: {
              success: {
                type: 'boolean',
                example: true,
              },
              statusCode: {
                type: 'number',
                example: status,
              },
              message: {
                type: 'string',
                example: description,
              },
              data: {
                $ref: getSchemaPath(model),
              },
              timestamp: {
                type: 'string',
                format: 'date-time',
                example: '2025-01-01T00:00:00.000Z',
              },
            },
          },
        ],
      },
    }),
  );
};

export const ApiErrorResponse = (
  status: number,
  description: string,
  example?: any,
) => {
  return ApiResponse({
    status,
    description,
    schema: {
      type: 'object',
      properties: {
        success: {
          type: 'boolean',
          example: false,
        },
        statusCode: {
          type: 'number',
          example: status,
        },
        message: {
          type: 'string',
          example: description,
        },
        timestamp: {
          type: 'string',
          format: 'date-time',
          example: '2025-01-01T00:00:00.000Z',
        },
        path: {
          type: 'string',
          example: '/api/auth/login',
        },
        ...(example && {
          errors: {
            type: 'object',
            example: example,
          },
        }),
      },
    },
  });
};