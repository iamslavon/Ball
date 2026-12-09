using System.ComponentModel.DataAnnotations;

namespace Ball.Api.Controllers.Api.Models;

/// <summary>The ID token Google Identity Services gave the client (its <c>credential</c>).</summary>
public sealed record GoogleSignInRequest([Required] string IdToken);
