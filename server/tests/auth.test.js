import { hasValidImageSignature } from "../src/middleware/uploadMiddleware.js";
import test from "node:test";import assert from "node:assert/strict";import app from "../src/app.js";
test("health endpoint reports that the API is alive",async()=>{const server=app.listen(0);try{const address=server.address();const response=await fetch(`http://127.0.0.1:${address.port}/api/health`);assert.equal(response.status,200);const body=await response.json();assert.equal(body.success,true);assert.equal(body.status,"alive");}finally{server.close();}});
test("unknown API paths return a structured 404",async()=>{const server=app.listen(0);try{const address=server.address();const response=await fetch(`http://127.0.0.1:${address.port}/api/v1/not-a-route`);assert.equal(response.status,404);const body=await response.json();assert.equal(body.success,false);assert.match(body.message,/Route not found/);}finally{server.close();}});
test("state-changing requests from untrusted origins are rejected",async()=>{const server=app.listen(0);try{const address=server.address();const response=await fetch(`http://127.0.0.1:${address.port}/api/v1/auth/logout`,{method:"POST",headers:{origin:"https://attacker.example","content-type":"application/json"},body:"{}"});assert.equal(response.status,403);}finally{server.close();}});

test("session endpoint returns an anonymous session without an error",async()=>{const server=app.listen(0);try{const address=server.address();const response=await fetch(`http://127.0.0.1:${address.port}/api/v1/auth/me`);assert.equal(response.status,200);const body=await response.json();assert.equal(body.success,true);assert.equal(body.data.user,null);}finally{server.close();}});

test("registration rejects invalid input before database access",async()=>{const server=app.listen(0);try{const address=server.address();const response=await fetch(`http://127.0.0.1:${address.port}/api/v1/auth/register`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({name:"",email:"not-an-email",password:"short"})});assert.equal(response.status,400);const body=await response.json();assert.equal(body.success,false);}finally{server.close();}});

test("profile read, edit and avatar upload require an authenticated session",async()=>{const server=app.listen(0);try{const address=server.address();const requests=[{path:"/api/v1/users/me",method:"GET"},{path:"/api/v1/users/me",method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({name:"Changed Name",avatar:"https://example.com/avatar.png"})},{path:"/api/v1/users/me/avatar",method:"POST"}];for(const request of requests){const response=await fetch(`http://127.0.0.1:${address.port}${request.path}`,request);assert.equal(response.status,401);}}finally{server.close();}});
test("registration rejects names and emails above the model limits",async()=>{const server=app.listen(0);try{const address=server.address();const invalidUsers=[{name:"n".repeat(81),email:"valid@example.com",password:"valid-password"},{name:"Valid User",email:`${"a".repeat(244)}@example.com`,password:"valid-password"}];for(const user of invalidUsers){const response=await fetch(`http://127.0.0.1:${address.port}/api/v1/auth/register`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(user)});assert.equal(response.status,400);}}finally{server.close();}});

test("registration rejects requests without a JSON body",async()=>{const server=app.listen(0);try{const address=server.address();const response=await fetch(`http://127.0.0.1:${address.port}/api/v1/auth/register`,{method:"POST"});assert.equal(response.status,400);const body=await response.json();assert.equal(body.success,false);}finally{server.close();}});

test("login rejects requests without a JSON body", async () => {
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/auth/login`,
      { method: "POST" }
    );
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.equal(body.success, false);
    assert.match(body.message, /Email and password are required/);
  } finally {
    server.close();
  }
});

test("login rejects empty credentials before database access", async () => {
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/auth/login`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "", password: "" }),
      }
    );
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.equal(body.success, false);
  } finally {
    server.close();
  }
});

test("logout clears the HTTP-only authentication cookie", async () => {
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/auth/logout`,
      { method: "POST" }
    );
    assert.equal(response.status, 200);
    const cookie = response.headers.get("set-cookie") || "";
    assert.match(cookie, /communitylink_token=/);
    assert.match(cookie, /Max-Age=0|Expires=/i);
  } finally {
    server.close();
  }
});


test("avatar validation accepts matching JPEG, PNG and WebP signatures", () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0x00]);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const webp = Buffer.from("RIFF0000WEBP", "ascii");

  assert.equal(hasValidImageSignature(jpeg, "image/jpeg"), true);
  assert.equal(hasValidImageSignature(png, "image/png"), true);
  assert.equal(hasValidImageSignature(webp, "image/webp"), true);
});

test("avatar validation rejects mismatched image MIME types", () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0x00]);

  assert.equal(hasValidImageSignature(jpeg, "image/png"), false);
  assert.equal(hasValidImageSignature(jpeg, "image/webp"), false);
});

test("avatar validation rejects unsupported, truncated and non-buffer data", () => {
  assert.equal(hasValidImageSignature(Buffer.from("not an image"), "image/jpeg"), false);
  assert.equal(hasValidImageSignature(Buffer.from([0xff, 0xd8]), "image/jpeg"), false);
  assert.equal(hasValidImageSignature("image bytes", "image/jpeg"), false);
  assert.equal(hasValidImageSignature(Buffer.alloc(0), "image/png"), false);
});
