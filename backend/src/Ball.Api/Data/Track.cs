namespace Ball.Api.Data;

/// <summary>A race track. <see cref="Definition"/> is JSON in the shared track format (shared/src/levels/LevelDef.ts).</summary>
public class Track
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Definition { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
