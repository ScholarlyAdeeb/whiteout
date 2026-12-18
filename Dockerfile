FROM node:22-bookworm-slim AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM public.ecr.aws/lambda/python:3.12
COPY requirements-ml.txt requirements-aws.txt ./
RUN pip install --only-binary=:all: --no-cache-dir -r requirements-aws.txt --target "${LAMBDA_TASK_ROOT}"
COPY api.py aws_app.py amazon_routes.py archive_check.py live.py conditions.py whiteout.py inference.py prior.py area.py ./
COPY experiments/stitched/*.joblib ./experiments/stitched/
COPY --from=ui /ui/dist ./frontend/dist
CMD ["aws_app.handler"]
