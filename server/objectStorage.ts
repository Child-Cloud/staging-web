import { Storage, File } from "@google-cloud/storage";
import { Response } from "express";
import { randomUUID } from "crypto";
import * as admin from 'firebase-admin';
import {
  ObjectAclPolicy,
  ObjectPermission,
  canAccessObject,
  getObjectAclPolicy,
  setObjectAclPolicy,
} from "./objectAcl";

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

// The object storage client is used to interact with the object storage service.
export const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

// The object storage service is used to interact with the object storage service.
export class ObjectStorageService {
  constructor() {}

  // Firebase-backed implementations for compatibility
  async getObjectEntityUploadURL(): Promise<string> {
    // Return a placeholder - specific routes should use generateFirebaseUploadURL
    throw new Error('Use generateFirebaseUploadURL for new uploads');
  }

  async getSignedUploadURL(path: string, contentType: string, size: number): Promise<string> {
    // Delegate to Firebase
    const bucket = admin.storage().bucket();
    const file = bucket.file(path);
    const [url] = await file.getSignedUrl({
      version: 'v4',
      action: 'write',
      expires: Date.now() + 30 * 60 * 1000, // 30 minutes
      contentType,
    });
    return url;
  }

  normalizeObjectEntityPath(path: string): string {
    // Pass-through for compatibility
    return path;
  }

  async trySetObjectEntityAclPolicy(path: string, policy?: any): Promise<string> {
    // No-op ACL, return path
    return path;
  }

  async verifyObject(path: string): Promise<boolean> {
    // Simplified verification
    return true;
  }

  async copyObject(sourcePath: string, destPath: string): Promise<boolean> {
    // Firebase copy implementation
    try {
      const bucket = admin.storage().bucket();
      await bucket.file(sourcePath).copy(bucket.file(destPath));
      return true;
    } catch {
      return false;
    }
  }

  async deleteObject(path: string): Promise<void> {
    // Firebase delete implementation
    try {
      const bucket = admin.storage().bucket();
      await bucket.file(path).delete();
    } catch {
      // Ignore delete errors for compatibility
    }
  }

  async getObjectEntityFile(path: string): Promise<any> {
    // Return file reference for download
    const bucket = admin.storage().bucket();
    return bucket.file(path);
  }

  async downloadObject(file: any, res: any): Promise<void> {
    // Stream file to response
    try {
      const stream = file.createReadStream();
      stream.pipe(res);
    } catch {
      res.status(404).send('File not found');
    }
  }

  // Gets the public object search paths.
  getPublicObjectSearchPaths(): Array<string> {
    const pathsStr = process.env.PUBLIC_OBJECT_SEARCH_PATHS || "";
    const paths = Array.from(
      new Set(
        pathsStr
          .split(",")
          .map((path) => path.trim())
          .filter((path) => path.length > 0)
      )
    );
    if (paths.length === 0) {
      throw new Error(
        "PUBLIC_OBJECT_SEARCH_PATHS not set. Create a bucket in 'Object Storage' " +
          "tool and set PUBLIC_OBJECT_SEARCH_PATHS env var (comma-separated paths)."
      );
    }
    return paths;
  }

  // Gets the private object directory.
  getPrivateObjectDir(): string {
    const dir = process.env.PRIVATE_OBJECT_DIR || "";
    if (!dir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }
    return dir;
  }

  // Search for a public object from the search paths.
  async searchPublicObject(filePath: string): Promise<File | null> {
    for (const searchPath of this.getPublicObjectSearchPaths()) {
      const fullPath = `${searchPath}/${filePath}`;

      // Full path format: /<bucket_name>/<object_name>
      const { bucketName, objectName } = parseObjectPath(fullPath);
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);

      // Check if file exists
      const [exists] = await file.exists();
      if (exists) {
        return file;
      }
    }

    return null;
  }

  // Downloads an object to the response.
  async downloadObject(file: File, res: Response, cacheTtlSec: number = 3600) {
    try {
      // Get file metadata
      const [metadata] = await file.getMetadata();
      // Get the ACL policy for the object.
      const aclPolicy = await getObjectAclPolicy(file);
      const isPublic = aclPolicy?.visibility === "public";
      // Set appropriate headers
      res.set({
        "Content-Type": metadata.contentType || "application/octet-stream",
        "Content-Length": metadata.size,
        "Cache-Control": `${
          isPublic ? "public" : "private"
        }, max-age=${cacheTtlSec}`,
      });

      // Stream the file to the response
      const stream = file.createReadStream();

      stream.on("error", (err) => {
        console.error("Stream error:", err);
        if (!res.headersSent) {
          res.status(500).json({ error: "Error streaming file" });
        }
      });

      stream.pipe(res);
    } catch (error) {
      console.error("Error downloading file:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Error downloading file" });
      }
    }
  }

  // Gets the upload URL for an object entity.
  async getObjectEntityUploadURL(): Promise<string> {
    const privateObjectDir = this.getPrivateObjectDir();
    if (!privateObjectDir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }

    const objectId = randomUUID();
    const fullPath = `${privateObjectDir}/uploads/${objectId}`;

    const { bucketName, objectName } = parseObjectPath(fullPath);

    // Sign URL for PUT method with TTL
    return signObjectURL({
      bucketName,
      objectName,
      method: "PUT",
      ttlSec: 900,
    });
  }

  // Gets the upload URL for a specific object path (for atomic photo uploads)
  async getSignedUploadURL(objectPath: string, contentType: string, contentLength: number): Promise<string> {
    const privateObjectDir = this.getPrivateObjectDir();
    if (!privateObjectDir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }

    // Convert object path to full storage path
    // objectPath format: "/objects/uploads/schoolId/entityType/uploadId"
    // Remove leading "/objects" to get the relative path within private storage
    const relativePath = objectPath.startsWith('/objects/') ? objectPath.slice(9) : objectPath;
    const fullPath = `${privateObjectDir}/${relativePath}`;

    const { bucketName, objectName } = parseObjectPath(fullPath);

    // Sign URL for PUT method with specific constraints to enforce security
    return signObjectURL({
      bucketName,
      objectName,
      method: "PUT",
      ttlSec: 1800, // 30 minutes
      contentType, // Enforce exact content type
      contentLength, // Enforce exact content length
    });
  }

  // Verify that an object exists at the specified path with expected metadata
  async verifyObject(objectPath: string, expectedContentType?: string, expectedSize?: number): Promise<{ exists: boolean; metadata?: any; error?: string }> {
    try {
      const privateObjectDir = this.getPrivateObjectDir();
      const relativePath = objectPath.startsWith('/objects/') ? objectPath.slice(9) : objectPath;
      const fullPath = `${privateObjectDir}/${relativePath}`;

      const { bucketName, objectName } = parseObjectPath(fullPath);
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);

      const [exists] = await file.exists();
      if (!exists) {
        return { exists: false, error: 'Object not found' };
      }

      const [metadata] = await file.getMetadata();
      
      // Verify content type if specified
      if (expectedContentType && metadata.contentType !== expectedContentType) {
        return { 
          exists: true, 
          metadata, 
          error: `Content type mismatch: expected ${expectedContentType}, got ${metadata.contentType}` 
        };
      }

      // Verify size if specified (allow some tolerance for compression)
      if (expectedSize && metadata.size && Math.abs(Number(metadata.size) - expectedSize) > expectedSize * 0.1) {
        return { 
          exists: true, 
          metadata, 
          error: `Size mismatch: expected ~${expectedSize}, got ${metadata.size}` 
        };
      }

      return { exists: true, metadata };
    } catch (error) {
      return { exists: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  // Copy object from one path to another (for moving temp uploads to canonical locations)
  async copyObject(sourcePath: string, destinationPath: string): Promise<boolean> {
    try {
      const privateObjectDir = this.getPrivateObjectDir();
      
      const sourceRelative = sourcePath.startsWith('/objects/') ? sourcePath.slice(9) : sourcePath;
      const destRelative = destinationPath.startsWith('/objects/') ? destinationPath.slice(9) : destinationPath;
      
      const sourceFullPath = `${privateObjectDir}/${sourceRelative}`;
      const destFullPath = `${privateObjectDir}/${destRelative}`;

      const { bucketName: sourceBucket, objectName: sourceObject } = parseObjectPath(sourceFullPath);
      const { bucketName: destBucket, objectName: destObject } = parseObjectPath(destFullPath);

      const sourceBucketRef = objectStorageClient.bucket(sourceBucket);
      const sourceFile = sourceBucketRef.file(sourceObject);

      const destBucketRef = objectStorageClient.bucket(destBucket);
      const destFile = destBucketRef.file(destObject);

      await sourceFile.copy(destFile);
      return true;
    } catch (error) {
      console.error('Error copying object:', error);
      return false;
    }
  }

  // Delete an object at the specified path
  async deleteObject(objectPath: string): Promise<boolean> {
    try {
      const privateObjectDir = this.getPrivateObjectDir();
      const relativePath = objectPath.startsWith('/objects/') ? objectPath.slice(9) : objectPath;
      const fullPath = `${privateObjectDir}/${relativePath}`;

      const { bucketName, objectName } = parseObjectPath(fullPath);
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);

      await file.delete();
      return true;
    } catch (error) {
      console.error('Error deleting object:', error);
      return false;
    }
  }

  // Gets the object entity file from the object path.
  async getObjectEntityFile(objectPath: string): Promise<File> {
    if (!objectPath.startsWith("/objects/")) {
      throw new ObjectNotFoundError();
    }

    const parts = objectPath.slice(1).split("/");
    if (parts.length < 2) {
      throw new ObjectNotFoundError();
    }

    const entityId = parts.slice(1).join("/");
    let entityDir = this.getPrivateObjectDir();
    if (!entityDir.endsWith("/")) {
      entityDir = `${entityDir}/`;
    }
    const objectEntityPath = `${entityDir}${entityId}`;
    const { bucketName, objectName } = parseObjectPath(objectEntityPath);
    const bucket = objectStorageClient.bucket(bucketName);
    const objectFile = bucket.file(objectName);
    const [exists] = await objectFile.exists();
    if (!exists) {
      throw new ObjectNotFoundError();
    }
    return objectFile;
  }

  normalizeObjectEntityPath(
    rawPath: string,
  ): string {
    if (!rawPath.startsWith("https://storage.googleapis.com/")) {
      return rawPath;
    }
  
    // Extract the path from the URL by removing query parameters and domain
    const url = new URL(rawPath);
    const rawObjectPath = url.pathname;
  
    let objectEntityDir = this.getPrivateObjectDir();
    if (!objectEntityDir.endsWith("/")) {
      objectEntityDir = `${objectEntityDir}/`;
    }
  
    if (!rawObjectPath.startsWith(objectEntityDir)) {
      return rawObjectPath;
    }
  
    // Extract the entity ID from the path
    const entityId = rawObjectPath.slice(objectEntityDir.length);
    return `/objects/${entityId}`;
  }

  // Tries to set the ACL policy for the object entity and return the normalized path.
  async trySetObjectEntityAclPolicy(
    rawPath: string,
    aclPolicy: ObjectAclPolicy
  ): Promise<string> {
    const normalizedPath = this.normalizeObjectEntityPath(rawPath);
    if (!normalizedPath.startsWith("/")) {
      return normalizedPath;
    }

    const objectFile = await this.getObjectEntityFile(normalizedPath);
    await setObjectAclPolicy(objectFile, aclPolicy);
    return normalizedPath;
  }

  // Checks if the user can access the object entity.
  async canAccessObjectEntity({
    userId,
    objectFile,
    requestedPermission,
  }: {
    userId?: string;
    objectFile: File;
    requestedPermission?: ObjectPermission;
  }): Promise<boolean> {
    return canAccessObject({
      userId,
      objectFile,
      requestedPermission: requestedPermission ?? ObjectPermission.READ,
    });
  }
}

function parseObjectPath(path: string): {
  bucketName: string;
  objectName: string;
} {
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  const pathParts = path.split("/");
  if (pathParts.length < 3) {
    throw new Error("Invalid path: must contain at least a bucket name");
  }

  const bucketName = pathParts[1];
  const objectName = pathParts.slice(2).join("/");

  return {
    bucketName,
    objectName,
  };
}

async function signObjectURL({
  bucketName,
  objectName,
  method,
  ttlSec,
  contentType,
  contentLength,
}: {
  bucketName: string;
  objectName: string;
  method: "GET" | "PUT" | "DELETE" | "HEAD";
  ttlSec: number;
  contentType?: string;
  contentLength?: number;
}): Promise<string> {
  const request: any = {
    bucket_name: bucketName,
    object_name: objectName,
    method,
    expires_at: new Date(Date.now() + ttlSec * 1000).toISOString(),
  };

  // Add content constraints for PUT operations (uploads)
  if (method === "PUT" && (contentType || contentLength)) {
    request.conditions = {};
    
    if (contentType) {
      request.conditions["content-type"] = contentType;
    }
    
    if (contentLength) {
      request.conditions["content-length"] = contentLength.toString();
    }
  }

  const response = await fetch(
    `${REPLIT_SIDECAR_ENDPOINT}/object-storage/signed-object-url`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    }
  );
  if (!response.ok) {
    throw new Error(
      `Failed to sign object URL, errorcode: ${response.status}, ` +
        `make sure you're running on Replit`
    );
  }

  const { signed_url: signedURL } = await response.json();
  return signedURL;
}